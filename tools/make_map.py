"""Build tools/map_data.json (SVG paths for the project atlas).

Sources (public domain / ISC):
  - Natural Earth 1:10m admin-1 states & provinces (Iran's 31 provinces)
  - world-atlas countries-50m (neighbouring countries, Natural Earth)

Usage:
  python3 tools/make_map.py <iran_provinces.geojson> <neighbors.geojson>
"""
import json
import math
import os
import sys

from shapely.geometry import box, shape, mapping
from shapely.ops import unary_union

LON0, LON1, LAT0, LAT1 = 43.6, 63.8, 24.6, 40.0
COS = math.cos(math.radians(32.3))
WIDTH = 1000
K = WIDTH / ((LON1 - LON0) * COS)
HEIGHT = round((LAT1 - LAT0) * K)


def proj(lon, lat):
    return ((lon - LON0) * COS * K, (LAT1 - lat) * K)


def ring_d(coords):
    pts = [proj(x, y) for x, y in coords]
    out, last = [], None
    for x, y in pts:
        p = (round(x, 1), round(y, 1))
        if p != last:
            out.append(p)
            last = p
    if len(out) < 3:
        return ""
    return "M" + "L".join(f"{x:g},{y:g}" for x, y in out) + "Z"


def geom_d(g):
    polys = [g] if g.geom_type == "Polygon" else list(getattr(g, "geoms", []))
    parts = []
    for p in polys:
        if p.geom_type != "Polygon" or p.is_empty:
            continue
        parts.append(ring_d(p.exterior.coords))
        for r in p.interiors:
            parts.append(ring_d(r.coords))
    return "".join(parts)


def slug(name):
    return name.lower().replace(" and ", "-").replace(" ", "-")


def main(prov_path, nb_path):
    clip = box(LON0 - 1, LAT0 - 1, LON1 + 1, LAT1 + 1)
    provinces = []
    shapes = []
    for f in json.load(open(prov_path))["features"]:
        g = shape(f["geometry"]).buffer(0)
        shapes.append(g)
        s = g.simplify(0.012, preserve_topology=True)
        c = g.representative_point() if f["properties"]["name"] != "Esfahan" else g.centroid
        cx, cy = proj(c.x, c.y)
        name = f["properties"]["name"].replace("Esfahan", "Isfahan")
        provinces.append({"name": name, "slug": slug(name), "d": geom_d(s),
                          "cx": round(cx, 1), "cy": round(cy, 1)})
    iran = unary_union(shapes).simplify(0.012)

    others = []
    for f in json.load(open(nb_path))["features"]:
        if f["properties"]["name"] == "Iran":
            continue
        g = shape(f["geometry"]).buffer(0).intersection(clip)
        if not g.is_empty:
            others.append(g.simplify(0.03, preserve_topology=True))
    nb = unary_union(others)

    data = {
        "width": WIDTH, "height": HEIGHT,
        "proj": {"lon0": LON0, "lat1": LAT1, "cos": COS, "k": K},
        "iran": geom_d(iran),
        "neighbors": geom_d(nb),
        "provinces": sorted(provinces, key=lambda p: p["name"]),
    }
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "map_data.json")
    json.dump(data, open(out, "w"), separators=(",", ":"))
    print("wrote", out, os.path.getsize(out) // 1024, "KB", WIDTH, "x", HEIGHT)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
