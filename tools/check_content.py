"""Checks content/site.json and content/ui.json before a build.

Run: python3 tools/check_content.py
Exits with an error message when a reference is broken (a product pointing to
a company that no longer exists, an image that is missing, ...).
The admin page runs the same checks before publishing.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from store import CONTENT, ROOT  # noqa: E402

errors, warnings = [], []


def err(msg):
    errors.append(msg)


def tr(v, where, required=True):
    if not isinstance(v, dict) or "en" not in v:
        err(f"{where}: expected a text in English and Persian")
        return
    if required and (v.get("en") in ("", None, [])):
        err(f"{where}: the English text is empty")
    if v.get("fa") in ("", None, []):
        warnings.append(f"{where}: no Persian text (English will be shown)")
    fa = json.dumps(v.get("fa"), ensure_ascii=False)
    if re.search("[\u064a\u0643]", fa):
        err(f"{where}: Persian text uses the Arabic letters ي or ك instead of ی or ک")


def unique(items, key, where):
    seen = set()
    for i, it in enumerate(items):
        k = it.get(key)
        if not k or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", str(k)):
            err(f"{where} #{i + 1}: identifier '{k}' must use lower-case letters, digits and hyphens")
        if k in seen:
            err(f"{where}: identifier '{k}' is used twice")
        seen.add(k)
    return seen


def image(path, where):
    if not path:
        err(f"{where}: no image")
    elif not os.path.exists(os.path.join(ROOT, "assets", "img", path)):
        err(f"{where}: image assets/img/{path} does not exist")


def main():
    with open(os.path.join(CONTENT, "site.json"), encoding="utf-8") as f:
        d = json.load(f)
    with open(os.path.join(CONTENT, "ui.json"), encoding="utf-8") as f:
        ui = json.load(f)
    with open(os.path.join(ROOT, "tools", "map_data.json"), encoding="utf-8") as f:
        provinces = {p["name"] for p in json.load(f)["provinces"]}
    from brand import ICONS

    tr(d["site"]["name"], "site name")
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", d["site"].get("email", "")):
        err("site: e-mail address is not valid")
    biz = unique(d["businesses"], "id", "business areas")
    if not biz:
        err("there must be at least one business area")
    for b in d["businesses"]:
        for k in ("verb", "name", "title", "text"):
            tr(b[k], f"business '{b['id']}' {k}")
        image(b.get("img"), f"business '{b['id']}'")
        if b.get("icon") not in ICONS:
            err(f"business '{b['id']}': unknown icon '{b.get('icon')}'")
    for i, s in enumerate(d["stats"]):
        tr(s["label"], f"key figure #{i + 1}")
        if not isinstance(s.get("value"), (int, float)):
            err(f"key figure #{i + 1}: the value must be a number")
    if not d["hero_slides"]:
        err("the home page needs at least one slide")
    for i, s in enumerate(d["hero_slides"]):
        if s.get("business") not in biz:
            err(f"slide #{i + 1}: unknown business area '{s.get('business')}'")
        image(s.get("img"), f"slide #{i + 1}")
        for k in ("title", "text"):
            if s.get(k) is not None:
                tr(s[k], f"slide #{i + 1} {k}", required=False)
    for i, p in enumerate(d["pillars"]):
        tr(p["title"], f"pillar #{i + 1} title")
        tr(p["text"], f"pillar #{i + 1} text")
        if p.get("icon") not in ICONS:
            err(f"pillar #{i + 1}: unknown icon '{p.get('icon')}'")
    gal = unique(d["gallery"], "id", "gallery")
    for g in d["gallery"]:
        tr(g["label"], f"gallery photo '{g['id']}'")
        image(g.get("img"), f"gallery photo '{g['id']}'")
    fam = unique(d["families"], "id", "product families")
    areas = unique(d["areas"], "id", "project categories")
    for a in d["areas"]:
        tr(a["label"], f"project category '{a['id']}'")
    sites = unique(d["sites"], "id", "sites")
    for s in d["sites"]:
        tr(s["name"], f"site '{s['id']}'")
        if s.get("province") not in provinces:
            err(f"site '{s['id']}': province '{s.get('province')}' is not on the map")
        if not (24 <= float(s.get("lat", 0)) <= 40 and 44 <= float(s.get("lon", 0)) <= 64):
            err(f"site '{s['id']}': coordinates are outside Iran")
    cos = unique(d["companies"], "slug", "companies")
    if not cos:
        err("there must be at least one company")
    for c in d["companies"]:
        w = f"company '{c['slug']}'"
        for k in ("name", "region", "tagline", "lead", "intro", "about", "quote"):
            tr(c[k], f"{w} {k}")
        image(c.get("cover"), w + " cover")
        image(c.get("logo"), w + " logo")
        if not c.get("areas"):
            err(f"{w}: choose at least one business area")
        for a in c.get("areas", []):
            if a not in biz:
                err(f"{w}: unknown business area '{a}'")
        for g in c.get("panels", []):
            if g not in gal:
                err(f"{w}: unknown gallery photo '{g}'")
        for i, a in enumerate(c.get("activities", [])):
            tr(a["title"], f"{w} activity #{i + 1}")
            if a.get("icon") not in ICONS:
                err(f"{w} activity #{i + 1}: unknown icon '{a.get('icon')}'")
    unique(d["products"], "id", "products")
    for p in d["products"]:
        w = f"product '{p['id']}'"
        for k in ("name", "form", "text", "uses"):
            tr(p[k], f"{w} {k}")
        for i, sp in enumerate(p.get("specs") or []):
            tr(sp.get("label"), f"{w} specification #{i + 1} label")
            tr(sp.get("value"), f"{w} specification #{i + 1} value")
        if p.get("family") not in fam:
            err(f"{w}: unknown family '{p.get('family')}'")
        if p.get("company") not in cos:
            err(f"{w}: unknown company '{p.get('company')}'")
        image(p.get("img"), w)
    unique(d["projects"], "id", "projects")
    for p in d["projects"]:
        w = f"project '{p['id']}'"
        tr(p["name"], w + " name")
        tr(p["text"], w + " text")
        if p.get("site") not in sites:
            err(f"{w}: unknown site '{p.get('site')}'")
        if p.get("area") not in areas:
            err(f"{w}: unknown category '{p.get('area')}'")
        if p.get("company") and p["company"] not in cos:
            err(f"{w}: unknown company '{p['company']}'")
        image(p.get("img"), w)
    missing = set(ui["en"]) - set(ui.get("fa", {}))
    if missing:
        warnings.append(f"interface texts without Persian: {', '.join(sorted(missing))}")

    for w in warnings:
        print("warning:", w)
    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)
    print(f"content OK ({len(d['companies'])} companies, {len(d['products'])} products, {len(d['projects'])} projects)")


if __name__ == "__main__":
    main()
