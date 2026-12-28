"""Persian (fa) content, read from content/site.json (the "fa" side of each text).

Typography rules (the admin page checks the first two):
- Persian letters only: «ی» and «ک», never the Arabic «ي» and «ك».
- Half-space (ZWNJ, U+200C) inside words: «می‌شود»، «شرکت‌ها»، «دانش‌بنیان».
- Ezafe after a silent «ه» is written «هٔ»: «زنجیرهٔ ارزش».
- Persian punctuation: «،» «؛» «؟» and guillemets « ».
- Digits are converted to Persian digits by the build script.
A missing Persian text falls back to English.
"""
from store import SITE_DATA as D, pick
from content import specs


def t(v):
    return pick(v, "fa")


SITE = {"name": t(D["site"]["name"])}

STATS = [t(s["label"]) for s in D["stats"]]

HERO_PANELS = {g["id"]: t(g["label"]) for g in D["gallery"]}

PILLARS = [(t(p["title"]), t(p["text"])) for p in D["pillars"]]

BUSINESSES = {b["id"]: {k: t(b[k]) for k in ("verb", "name", "title", "text")} for b in D["businesses"]}

FAMILIES = {f["id"]: t(f["label"]) for f in D["families"]}

PRODUCTS = {p["id"]: {**{k: t(p[k]) for k in ("name", "form", "text", "uses")}, "specs": specs(p, "fa")} for p in D["products"]}

HERO_TEXT = [(t(s.get("title")) or "", t(s.get("text")) or "") for s in D["hero_slides"]]

AREA_LABELS = {a["id"]: t(a["label"]) for a in D["areas"]}

PROVINCES = {p["name"]: p["fa"] for p in D["provinces"] if p.get("fa")}

SITES = {s["id"]: t(s["name"]) for s in D["sites"]}

PROJECTS = {p["id"]: (t(p["name"]), t(p["text"])) for p in D["projects"]}

MAP = {g: {m["en"]: m["fa"] for m in D["map_labels"] if m["group"] == g} for g in ("seas", "countries")}

COMPANIES = {c["slug"]: {**{k: t(c[k]) for k in ("name", "region", "tagline", "lead", "intro", "about")},
                         "activities": [(t(a["title"]), t(a["text"])) for a in c["activities"]],
                         "quote": t(c["quote"])}
             for c in D["companies"]}
