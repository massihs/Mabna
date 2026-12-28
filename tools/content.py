"""English content, read from content/site.json.

Edit the content with the admin page (/admin/) or in content/site.json,
then run `python3 tools/build.py`. This module only gives the data the
shape that build.py expects.
"""
from store import SITE_DATA as D, pick


def t(v):
    return pick(v, "en")


SITE = {"name": t(D["site"]["name"]), "email": D["site"]["email"], "domain": D["site"]["domain"],
        "url": D["site"]["url"].rstrip("/")}

STATS = [(s["value"], s["suffix"], t(s["label"])) for s in D["stats"]]

# Full-screen slides of the home hero: (business id, wide image), and their headline and text
# (empty: the business title and text are used).
HERO_SLIDES = [(s["business"], s["img"]) for s in D["hero_slides"]]
HERO_TEXT = [(t(s.get("title")) or "", t(s.get("text")) or "") for s in D["hero_slides"]]


def specs(p, lang):
    """Typical specifications of a product: [(label, value)]."""
    return [(pick(s["label"], lang), pick(s["value"], lang)) for s in p.get("specs") or []]

PILLARS = [(p["icon"], t(p["title"]), t(p["text"])) for p in D["pillars"]]

# Photographs used in the galleries of the company pages: (id, caption).
HERO_PANELS = [(g["id"], t(g["label"])) for g in D["gallery"]]
GALLERY_IMG = {g["id"]: g["img"] for g in D["gallery"]}

# Ordered as a value chain: from the ground to the market.
BUSINESSES = [dict(b, **{k: t(b[k]) for k in ("verb", "name", "title", "text")}) for b in D["businesses"]]

FAMILIES = {f["id"]: t(f["label"]) for f in D["families"]}

PRODUCTS = [dict(p, **{k: t(p[k]) for k in ("name", "form", "text", "uses")}, specs=specs(p, "en")) for p in D["products"]]

AREA_LABELS = {a["id"]: t(a["label"]) for a in D["areas"]}

SITES = {s["id"]: {"name": t(s["name"]), "province": s["province"], "lat": s["lat"], "lon": s["lon"]}
         for s in D["sites"]}

# Provinces shaded on the map: those that hold at least one site.
HIGHLIGHT_PROVINCES = list(dict.fromkeys(s["province"] for s in SITES.values()))

PROJECTS = [dict(p, name=t(p["name"]), text=t(p["text"]), company=p.get("company") or None) for p in D["projects"]]

_CO_TEXT = ("name", "region", "tagline", "lead", "intro", "about", "quote")
COMPANIES = [dict(c, **{k: t(c[k]) for k in _CO_TEXT},
                  activities=[(a["icon"], t(a["title"]), t(a["text"])) for a in c["activities"]])
             for c in D["companies"]]
