"""Generate the static site in English (default) and Persian.

Usage: python3 tools/build.py
Inputs:  tools/content.py (English content), tools/content_fa.py (Persian content),
         tools/i18n.py (interface strings), tools/map_data.json
Outputs: index.html, companies/*.html          English, left to right
         fa/index.html, fa/companies/*.html    Persian, right to left
         404.html, sitemap.xml, robots.txt
"""
import datetime
import hashlib
import html
import json
import os
import re
import sys
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content as EN  # noqa: E402
import content_fa as FA  # noqa: E402
from i18n import UI  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MAP = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "map_data.json")))
SITE = EN.SITE
E = html.escape
FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
LANGS = ("en", "fa")

# ------------------------------------------------------------------ icons and brand
from brand import DIRECTIONAL, ICONS, emblem  # noqa: E402


def _version(rel):
    """Short fingerprint of an asset, added to its URL so browsers (Safari on iPhone above all)
    fetch the new file as soon as it changes instead of keeping the old one in cache."""
    with open(os.path.join(ROOT, rel), "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]


CSS_V = _version("assets/css/style.css")
JS_V = _version("assets/js/main.js")


BIZ_ICON = {b["id"]: b.get("icon") or "layers" for b in EN.BUSINESSES}


def icon(name, cls="ico"):
    if name in DIRECTIONAL:
        cls += " ico--dir"
    shapes = re.sub(r"<(path|circle|rect|line|polyline|polygon|ellipse)\b", r'<\1 pathLength="1"', ICONS.get(name, ICONS["layers"]))
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{shapes}</svg>'


ARROW = icon("arrow-r")
FETCH_HIGH = ' fetchpriority="high"'


def em(text):
    """Headline with its emphasised part: *words* become <em>words</em>."""
    out, on = [], False
    for k, part in enumerate(text.split("*")):
        if k:
            out.append("<em>" if not on else "</em>")
            on = not on
        out.append(part)
    return "".join(out)


def lines(parts, em_last=False):
    return "".join(f'<span class="line{" line--em" if em_last and i == len(parts) - 1 else ""}"><span style="--i:{i}">{p}</span></span>'
                   for i, p in enumerate(parts))


def proj(lat, lon):
    p = MAP["proj"]
    return ((lon - p["lon0"]) * p["cos"] * p["k"], (p["lat1"] - lat) * p["k"])


# ------------------------------------------------------------------ localisation
def localize(lang):
    """Site content for one language, with the same shape in every language."""
    fa = lang == "fa"

    def prov(n):
        return FA.PROVINCES.get(n, n) if fa else n

    def over(item, table, key):
        return dict(item, **table[item[key]]) if fa else item

    stats = [(n, s, FA.STATS[i] if fa else label) for i, (n, s, label) in enumerate(EN.STATS)]
    businesses = [over(b, FA.BUSINESSES, "id") for b in EN.BUSINESSES]
    pillars = [(ic, *(FA.PILLARS[i] if fa else (t, d))) for i, (ic, t, d) in enumerate(EN.PILLARS)]
    products = [over(p, FA.PRODUCTS, "id") for p in EN.PRODUCTS]
    sites = {k: dict(v, name=FA.SITES[k] if fa else v["name"], province=prov(v["province"]))
             for k, v in EN.SITES.items()}
    projects = [dict(p, **dict(zip(("name", "text"), FA.PROJECTS[p["id"]]))) if fa else p for p in EN.PROJECTS]
    companies = []
    for c in EN.COMPANIES:
        if fa:
            t = FA.COMPANIES[c["slug"]]
            acts = [(c["activities"][k][0], *t["activities"][k]) for k in range(len(c["activities"]))]
            c = dict(c, **{k: v for k, v in t.items() if k != "activities"}, activities=acts)
        companies.append(c)
    texts = FA.HERO_TEXT if fa else EN.HERO_TEXT
    hero = []
    for i, (bid, img) in enumerate(EN.HERO_SLIDES):
        b = next(x for x in businesses if x["id"] == bid)
        title, text = texts[i] if i < len(texts) else ("", "")
        hero.append({"id": bid, "img": img, "title": title or b["title"], "text": text or b["text"]})
    return SimpleNamespace(
        hero=hero, stats=stats, businesses=businesses, business={b["id"]: b for b in businesses}, pillars=pillars,
        panels=FA.HERO_PANELS if fa else dict(EN.HERO_PANELS), families=FA.FAMILIES if fa else EN.FAMILIES,
        products=products, areas=FA.AREA_LABELS if fa else EN.AREA_LABELS, prov=prov, sites=sites,
        projects=projects, companies=companies, company={c["slug"]: c for c in companies},
        seas=FA.MAP["seas"] if fa else {}, countries=FA.MAP["countries"] if fa else {},
    )


DATA = {lang: localize(lang) for lang in LANGS}


class Page:
    """Language, relative base path and URL path of the page being built, plus helpers."""

    def __init__(self, lang, path, base=None):
        self.lang, self.path, self.rtl = lang, path, lang == "fa"
        self.base = base if base is not None else "../" * (path.count("/") + (1 if self.rtl else 0))
        self.ui, self.d = UI[lang], DATA[lang]
        self.pre = "fa/" if self.rtl else ""

    def t(self, key, **kw):
        s = self.ui[key]
        return s.format(**kw) if kw else s

    def h(self, key, **kw):
        """Headline text with its emphasis marked up."""
        return em(self.t(key, **kw))

    def n(self, x):
        s = str(x)
        return s.translate(FA_DIGITS) if self.rtl else s

    def nn(self, i):
        return self.n(f"{i:02d}")

    def home(self, anchor=""):
        return f"{self.base}{self.pre}index.html{anchor}"

    def co(self, slug):
        return f"{self.base}{self.pre}companies/{slug}.html"

    def img(self, p):
        return f"{self.base}assets/img/{p}"

    def other(self):
        if self.path == "404.html":
            return f"{self.base}fa/index.html"
        return f"{self.base}{self.path}" if self.rtl else f"{self.base}fa/{self.path}"

    def coord(self, lat, lon):
        if not self.rtl:
            return f"{lat:.2f}°N {lon:.2f}°E"

        def f(v):
            return self.n(f"{v:.2f}").replace(".", "٫")
        return f"{f(lat)}° شمالی، {f(lon)}° شرقی"

    def count(self, n):
        js = self.ui["js"]
        return (js["project_1"] if n == 1 else js["project_n"]).format(n=self.n(n))

    def areas_of(self, c):
        return " · ".join(self.d.business[a]["name"] for a in c["areas"])

    def logo(self, c, cls="logo-tile", alt=""):
        return (f'<span class="{cls}"><img src="{self.img(c.get("logo") or "logos/" + c["slug"] + ".png")}" alt="{E(alt)}" '
                f'loading="lazy"></span>')

    def pic(self, src, alt="", cls="", defer=False, extra=""):
        """Image with a portrait crop for phones when one exists (made by tools/make_mobile.py)."""
        name = os.path.basename(src)
        mobile = src.startswith("business/") and os.path.exists(os.path.join(ROOT, "assets", "img", "m", name))
        c = f' class="{cls}"' if cls else ""
        img = f'<img {"data-src" if defer else "src"}="{self.img(src)}" alt="{E(alt)}"{c}{extra}>'
        if not mobile:
            return img
        return (f'<picture><source media="(max-width: 640px) and (orientation: portrait)" '
                f'{"data-srcset" if defer else "srcset"}="{self.img("m/" + name)}">{img}</picture>')


def local_year(lang):
    d = datetime.date.today()
    if lang != "fa":
        return str(d.year)
    return str(d.year - (621 if (d.month, d.day) >= (3, 21) else 622)).translate(FA_DIGITS)


# ------------------------------------------------------------------ chrome
FONTS = {
    "en": ["https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400..700&display=swap",
           # the only Persian on English pages: the language switch and the word mabna
           "https://fonts.googleapis.com/css2?family=Vazirmatn:wght@500;700"
           "&text=%D9%81%D8%A7%D8%B1%D8%B3%DB%8C%D9%85%D8%A8%D9%86%D8%A7%D9%8E&display=swap"],
    "fa": ["https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400..800"
           "&family=Libre+Franklin:wght@400..600&display=swap"],
}


def head(P, title, desc, extra="", alternates=True):
    path = "" if P.path == "index.html" else P.path
    url_en, url_fa = f'{SITE["url"]}/{path}', f'{SITE["url"]}/fa/{path}'
    url = url_fa if P.rtl else url_en
    alt = (f'<link rel="alternate" hreflang="en" href="{url_en}">\n<link rel="alternate" hreflang="fa" href="{url_fa}">\n'
           f'<link rel="alternate" hreflang="x-default" href="{url_en}">\n') if alternates else ""
    js = dict(P.ui["js"], lang=P.lang)
    fonts = "\n".join(f'<link rel="stylesheet" href="{u}">' for u in FONTS[P.lang])
    return f"""<!doctype html>
<html lang="{P.lang}" dir="{"rtl" if P.rtl else "ltr"}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
{alt}<meta property="og:type" content="website">
<meta property="og:locale" content="{"fa_IR" if P.rtl else "en_US"}">
<meta property="og:site_name" content="{E(P.t("holding"))}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE["url"]}/assets/img/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0e2340">
<link rel="icon" href="{P.img("brand/favicon.svg")}" type="image/svg+xml">
<link rel="icon" href="{P.img("brand/favicon-32.png")}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{P.img("brand/apple-touch-icon.png")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{fonts}
<link rel="stylesheet" href="{P.base}assets/css/style.css?v={CSS_V}">
<script>document.documentElement.classList.add('js');try{{var t=localStorage.getItem('mabna-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<script type="application/json" id="i18n">{json.dumps(js, ensure_ascii=False)}</script>
{extra}</head>
<body>
<a class="skip" href="#main">{P.t("skip")}</a>"""


def brand(P, cls="brand"):
    return f"""<a class="{cls}" href="{P.home()}" aria-label="{E(P.t("home_aria"))}">
      {emblem("brand__mark")}
      <span class="brand__word">{P.t("brand_1")}<small>{P.t("brand_2")}</small></span>
    </a>"""


def lang_switch(P, cls="lang"):
    other = "en" if P.rtl else "fa"
    return (f'<a class="{cls}" href="{P.other()}" hreflang="{other}" lang="{other}" '
            f'aria-label="{E(P.t("switch_aria"))}" data-lang-switch>{icon("globe")}'
            f'<span class="lang__long">{P.t("switch_label")}</span><span class="lang__short">{P.t("switch_short")}</span></a>')


def nav_tail(P):
    return [(P.t("products"), "#products"), (P.t("projects"), "#projects"), (P.t("sustainability"), "#responsibility")]


def quick_links(P, h):
    return (f'<a href="{h}#contact" data-topic="investment">{P.t("investors")}</a>'
            f'<a href="{h}#contact" data-topic="careers">{P.t("careers")}</a>'
            f'<a href="{h}#contact" data-topic="media">{P.t("media")}</a>')


def header(P, home):
    h = "" if home else P.home()
    d = P.d
    biz = "".join(f"""<li><a href="{h}#biz-{b["id"]}"><span class="mega__n">{icon(BIZ_ICON[b["id"]])}</span>
      <span><b>{E(b["name"])}</b><small>{E(b["title"])}</small></span></a></li>""" for i, b in enumerate(d.businesses))
    cos = "".join(f"""<li><a href="{P.co(c["slug"])}">{P.logo(c)}
      <span><b>{E(c["name"])}</b><small>{E(P.areas_of(c))}</small></span></a></li>""" for c in d.companies)
    tail = "".join(f'<a class="nav__link" href="{h}{a}">{n}</a>' for n, a in nav_tail(P))
    chev = icon("chev", "ico nav__chev")
    big = ([(P.t("about"), "#about"), (P.t("biz_areas"), "#businesses"), (P.t("companies"), "#companies")]
           + nav_tail(P) + [(P.t("contact"), "#contact")])
    big_html = "".join(f'<li style="--i:{i}"><a href="{h}{a}">{n}{icon("arrow-r", "ico menu__go")}</a></li>'
                       for i, (n, a) in enumerate(big))
    mcos = "".join(f'<li><a href="{P.co(c["slug"])}">{E(c["name"])}</a></li>' for c in d.companies)
    return f"""
<header class="hdr is-top" data-header>
  <div class="hdr__bar">
    <div class="hdr__barin">
      <span>{P.t("bar")}</span>
      <nav aria-label="{E(P.t("quick"))}">
        {quick_links(P, h)}
        <a href="mailto:{SITE["email"]}">{icon("mail")}<span dir="ltr">{SITE["email"]}</span></a>
      </nav>
    </div>
  </div>
  <div class="hdr__in">
    {brand(P)}
    <nav class="hdr__nav" aria-label="{E(P.t("nav_main"))}">
      <a class="nav__link" href="{h}#about">{P.t("about")}</a>
      <div class="nav__item" data-mega>
        <button class="nav__link" type="button" aria-expanded="false" aria-controls="mega-biz">{P.t("biz_areas")} {chev}</button>
        <div class="mega" id="mega-biz">
          <div class="mega__in">
            <div class="mega__intro">
              <p class="eyebrow">{P.t("biz_areas")}</p>
              <p class="mega__title">{P.t("mega_biz_title")}</p>
              <a class="link" href="{h}#businesses">{P.t("overview")} {ARROW}</a>
            </div>
            <ul class="mega__biz">{biz}</ul>
          </div>
        </div>
      </div>
      <div class="nav__item" data-mega>
        <button class="nav__link" type="button" aria-expanded="false" aria-controls="mega-cos">{P.t("companies")} {chev}</button>
        <div class="mega" id="mega-cos">
          <div class="mega__in">
            <div class="mega__intro">
              <p class="eyebrow">{P.t("portfolio")}</p>
              <p class="mega__title">{P.h("seven_one")}</p>
              <a class="link" href="{h}#companies">{P.t("all_companies")} {ARROW}</a>
            </div>
            <ul class="mega__cos">{cos}</ul>
          </div>
        </div>
      </div>
      {tail}
    </nav>
    <div class="hdr__tools">
      {lang_switch(P)}
      <a class="btn btn--sm hdr__cta" href="{h}#contact">{P.t("contact_us")}</a>
      <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="{E(P.t("open_menu"))}"><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="menu" id="menu" hidden>
  <div class="menu__in">
    <ol class="menu__big">{big_html}</ol>
    <div class="menu__side">
      <a class="btn btn--accent btn--block menu__cta" href="{h}#contact">{P.t("contact_us")} {ARROW}</a>
      <div class="menu__quick">{quick_links(P, h)}{lang_switch(P, "lang lang--menu")}</div>
      <p class="menu__label">{P.t("group_companies")}</p>
      <ul class="menu__cos">{mcos}</ul>
      <p class="menu__label">{P.t("contact")}</p>
      <a href="mailto:{SITE["email"]}" class="menu__mail" dir="ltr">{SITE["email"]}</a>
    </div>
  </div>
</div>
<main id="main">"""


def footer(P, products=True):
    d = P.d
    comp = "".join(f'<li><a href="{P.co(c["slug"])}">{E(c["name"])}</a></li>' for c in d.companies)
    biz = "".join(f'<li><a href="{P.home("#biz-" + b["id"])}">{E(b["name"])}</a></li>' for b in d.businesses)
    group = "".join(f'<li><a href="{P.home(a)}">{n}</a></li>' for n, a in
                    [(P.t("about_group"), "#about"), (P.t("products"), "#products"), (P.t("atlas"), "#projects"),
                     (P.t("sustainability"), "#responsibility"), (P.t("contact_us"), "#contact")])
    pdata = {p["id"]: {
        "name": p["name"], "family": d.families[p["family"]], "form": p["form"], "text": p["text"],
        "uses": p["uses"], "specs": p.get("specs") or [], "company": d.company[p["company"]]["name"], "slug": p["company"],
        "href": P.co(p["company"]), "img": P.img(p.get("img") or f"products/{p['id']}.webp"),
    } for p in d.products}
    drawer = f"""
<dialog class="drawer" id="drawer" aria-labelledby="dr-title">
  <div class="drawer__panel">
    <button class="drawer__close" type="button" data-close aria-label="{E(P.t("close"))}">{icon("plus")}</button>
    <div class="drawer__img"><img alt="" data-dr="img"></div>
    <div class="drawer__body">
      <p class="eyebrow" data-dr="family"></p>
      <h3 id="dr-title" data-dr="name"></h3>
      <p class="drawer__text" data-dr="text"></p>
      <dl class="drawer__specs">
        <div><dt>{P.t("form_k")}</dt><dd data-dr="form"></dd></div>
        <div><dt>{P.t("supplied")}</dt><dd><a data-dr="company" href="#"></a></dd></div>
      </dl>
      <p class="drawer__h">{P.t("specs")}</p>
      <dl class="drawer__specs drawer__specs--tech" data-dr="specs"></dl>
      <p class="drawer__note">{P.t("specs_v")}</p>
      <p class="drawer__h">{P.t("uses")}</p>
      <ul class="tags" data-dr="uses"></ul>
      <a class="btn btn--accent" href="{P.home("#contact")}" data-dr="quote" data-topic="products">{P.t("quote_btn")} {ARROW}</a>
    </div>
  </div>
</dialog>
<script type="application/json" id="product-data">{json.dumps(pdata, ensure_ascii=False)}</script>""" if products else ""
    return f"""</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr__top">
      {brand(P, "brand brand--ftr")}
      <p class="ftr__claim">{P.h("claim")}</p>
      <a class="btn btn--accent" href="{P.home("#contact")}">{P.t("contact_us")} {ARROW}</a>
    </div>
    <div class="ftr__grid">
      <div class="ftr__intro">
        <p class="ftr__h">{P.t("holding")}</p>
        <p class="ftr__about">{P.t("ftr_about")}</p>
        <a class="ftr__mail" href="mailto:{SITE["email"]}">{icon("mail")}<span dir="ltr">{SITE["email"]}</span></a>
      </div>
      <div><p class="ftr__h">{P.t("biz_areas")}</p><ul>{biz}</ul></div>
      <div><p class="ftr__h">{P.t("group_companies")}</p><ul>{comp}</ul></div>
      <div><p class="ftr__h">{P.t("the_group")}</p><ul>{group}</ul></div>
    </div>
    <div class="ftr__bottom">
      <span>&copy; <span data-year>{local_year(P.lang)}</span> {P.t("rights")}</span>
      <span>{P.t("map_data")}</span>
      {lang_switch(P, "lang lang--ftr")}
      <div class="theme" role="group" aria-label="{E(P.t("theme"))}">
        <button type="button" data-set-theme="light">{P.t("light")}</button><button type="button" data-set-theme="dark">{P.t("dark")}</button><button type="button" data-set-theme="auto">{P.t("auto")}</button>
      </div>
      <a href="#main" class="ftr__top-link">{P.t("top")} &uarr;</a>
    </div>
  </div>
</footer>{drawer}
<script src="{P.base}assets/js/main.js?v={JS_V}" defer></script>
</body>
</html>
"""


# ------------------------------------------------------------------ components
def map_svg(P, site_ids=None, interactive=True, crop=None, label=None):
    d = P.d
    W, H = MAP["width"], MAP["height"]
    vb = crop or (0, 0, W, H)
    hl = set(EN.HIGHLIGHT_PROVINCES)
    provs = "".join(
        f'<path d="{p["d"]}" class="{"is-hl" if p["name"] in hl else ""}" data-prov="{E(d.prov(p["name"]))}"/>'
        for p in MAP["provinces"])
    plabels = "".join(
        f'<text x="{p["cx"]}" y="{p["cy"]}" class="map__plabel">{E(d.prov(p["name"]))}</text>'
        for p in MAP["provinces"] if p["name"] in hl)
    seas = [("Caspian Sea", 38.7, 51.2), ("Persian Gulf", 27.4, 51.0), ("Gulf of Oman", 25.0, 58.6)]
    countries = [("IRAQ", 33.0, 44.4), ("TURKMENISTAN", 39.2, 58.6), ("AFGHANISTAN", 33.6, 63.2),
                 ("PAKISTAN", 26.6, 63.2), ("SAUDI ARABIA", 26.2, 45.6)]
    labels = "".join(f'<text x="{proj(la, lo)[0]:.0f}" y="{proj(la, lo)[1]:.0f}" class="map__sea">{d.seas.get(n, n)}</text>'
                     for n, la, lo in seas)
    labels += "".join(f'<text x="{proj(la, lo)[0]:.0f}" y="{proj(la, lo)[1]:.0f}" class="map__country">{d.countries.get(n, n)}</text>'
                      for n, la, lo in countries)
    sep = P.ui["js"]["sep"]
    sites = []
    for sid, s in d.sites.items():
        if site_ids is not None and sid not in site_ids:
            continue
        x, y = proj(s["lat"], s["lon"])
        projs = [p for p in d.projects if p["site"] == sid]
        areas = " ".join(sorted({p["area"] for p in projs}))
        n = len(projs)
        attrs = (f' tabindex="0" role="button" aria-label="{E(s["name"])}{sep}{E(s["province"])}: {E(P.count(n))}"'
                 if interactive else "")
        big = n > 1 and interactive
        sites.append(f"""<g class="site" data-site="{sid}" data-areas="{areas}" transform="translate({x:.1f} {y:.1f})"{attrs}>
  <g class="site__mk"><circle class="site__halo" r="22"/><circle class="site__ring" r="11"/><circle class="site__dot" r="{8 if big else 6}"/>
  {f'<text class="site__n" y="3.5">{P.n(n)}</text>' if big else ''}
  <text class="site__label" x="{-16 if P.rtl else 16}" y="-12">{E(s["name"])}</text></g>
</g>""")
    return f"""<svg class="map" viewBox="{' '.join(str(round(v)) for v in vb)}" role="img" aria-label="{E(label or P.t("map_label"))}" preserveAspectRatio="xMidYMid meet">
<rect class="map__sea-bg" x="-200" y="-200" width="{W + 400}" height="{H + 400}"/>
<path class="map__nb" d="{MAP["neighbors"]}"/>
<path class="map__plinth" d="{MAP["iran"]}" transform="translate(0 16)"/>
<path class="map__plinth map__plinth--2" d="{MAP["iran"]}" transform="translate(0 8)"/>
<g class="map__prov">{provs}</g>
<path class="map__iran" d="{MAP["iran"]}"/>
<g class="map__labels">{labels}{plabels}</g>
<g class="map__sites">{"".join(sites)}</g>
</svg>"""


def crop_for(site_ids, pad=300, ratio=4 / 3):
    pts = [proj(EN.SITES[s]["lat"], EN.SITES[s]["lon"]) for s in site_ids]
    x0, x1 = min(p[0] for p in pts) - pad, max(p[0] for p in pts) + pad
    y0, y1 = min(p[1] for p in pts) - pad, max(p[1] for p in pts) + pad
    w, h = x1 - x0, y1 - y0
    if w / h < ratio:
        x0 -= (h * ratio - w) / 2
        w = h * ratio
    else:
        y0 -= (w / ratio - h) / 2
        h = w / ratio
    return (x0, y0, w, h)


def product_card(P, p, i):
    sp = p.get("specs") or []
    specs = ('<span class="pcard__specs">' + "".join(
        f'<span class="pcard__spec"><span>{E(k)}</span><b>{E(v)}</b></span>' for k, v in sp[:2]) + '</span>') if sp else ""
    return f"""<li class="pcard reveal" style="--d:{i % 4}" data-family="{p["family"]}">
  <button type="button" class="pcard__btn" data-product="{p["id"]}" aria-haspopup="dialog">
    <span class="pcard__img"><img src="{P.img(p.get("img") or "products/" + p["id"] + ".webp")}" alt="" loading="lazy" width="960" height="857"></span>
    <span class="pcard__body">
      <span class="pcard__fam">{E(P.d.families[p["family"]])}</span>
      <span class="pcard__name">{E(p["name"])}</span>
      <span class="pcard__co">{E(P.d.company[p["company"]]["name"])}</span>
      <span class="pcard__text">{E(p["text"])}</span>
      {specs}
      <span class="pcard__more">{P.t("view_details")} {icon("plus")}</span>
    </span>
  </button>
</li>"""


def project_row(P, p):
    s = P.d.sites[p["site"]]
    co = P.d.company.get(p["company"]) if p["company"] else None
    co_html = (f'<a class="prow__co" href="{P.co(co["slug"])}">{E(co["name"])} {icon("arrow-ur")}</a>'
               if co else f'<span class="prow__co prow__co--muted">{P.t("holding")}</span>')
    return f"""<li class="prow" data-site="{p["site"]}" data-area="{p["area"]}">
  <div class="prow__img"><img src="{P.img(p["img"])}" alt="" loading="lazy"></div>
  <div class="prow__body">
    <p class="prow__meta"><span class="pill pill--{p["area"]}">{P.d.areas[p["area"]]}</span><span>{icon("pin")}{E(s["name"])}{P.ui["js"]["sep"]}{E(s["province"])}</span></p>
    <h3>{E(p["name"])}</h3>
    <p class="prow__text">{E(p["text"])}</p>
    {co_html}
  </div>
</li>"""


def chain_static(P, c):
    return "".join(f"""<li class="{"is-on" if b["id"] in c["areas"] else ""}"><span class="vchain__dot">{icon(BIZ_ICON[b["id"]])}</span><span class="vchain__verb">{E(b["verb"])}</span><span class="vchain__name">{E(b["name"])}</span></li>"""
                   for k, b in enumerate(P.d.businesses))


# ------------------------------------------------------------------ home
def build_home(lang):
    P = Page(lang, "index.html")
    d = P.d
    n_slides = len(d.hero)
    slides = "".join(
        f'<figure class="hero__slide{" is-active" if i == 0 else ""}" data-slide>'
        f'{P.pic(s["img"], defer=i > 0, extra=(FETCH_HIGH if i == 0 else "") + " decoding=" + chr(34) + "async" + chr(34))}</figure>'
        for i, s in enumerate(d.hero))
    tabs = "".join(
        f'<button type="button" class="hero__tab{" is-active" if i == 0 else ""}" data-slide-to="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
        f'<span class="hero__prog"><i></i></span><span class="hero__tabl">{E(d.business[s["id"]]["name"])}</span></button>'
        for i, s in enumerate(d.hero))
    texts = []
    for i, s in enumerate(d.hero):
        second = ((P.t("see_products"), "#products") if s["id"] in ("mining", "industrial", "trading")
                  else (P.t("our_companies"), "#companies"))
        texts.append(f"""<div class="hero__text{" is-active" if i == 0 else ""}" data-cap>
        <p class="hero__area">{icon(BIZ_ICON[s["id"]])}{E(d.business[s["id"]]["name"])}</p>
        <p class="hero__title">{E(s["title"])}</p>
        <p class="hero__lead">{E(s["text"])}</p>
        <div class="hero__cta">
          <a class="btn btn--accent" href="#biz-{s["id"]}">{P.t("learn_more")} {ARROW}</a>
          <a class="btn btn--outline" href="{second[1]}">{second[0]}</a>
        </div>
      </div>""")
    pause_ico = ('<svg class="ico ico--pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>'
                 '<svg class="ico ico--play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>')

    stats = "".join(
        f'<li><b><span data-count="{n}">{P.n(n)}</span>{f"<sup>{s}</sup>" if s else ""}</b><span>{E(lab)}</span></li>'
        for i, (n, s, lab) in enumerate(d.stats))
    pillars = "".join(f"""<li class="pillar reveal" style="--d:{i}">
  <span class="ibox">{icon(ic)}</span><h3>{E(t)}</h3><p>{E(txt)}</p>
</li>""" for i, (ic, t, txt) in enumerate(d.pillars))

    steps, panels = [], []
    for i, b in enumerate(d.businesses):
        on = i == 0
        steps.append(f"""<button type="button" class="btab{" is-active" if on else ""}" role="tab" id="tab-{b["id"]}" aria-controls="biz-{b["id"]}" aria-selected="{"true" if on else "false"}" tabindex="{0 if on else -1}" data-tab="{b["id"]}">{icon(BIZ_ICON[b["id"]])}<span>{E(b["name"])}</span></button>""")
        cos = [c for c in d.companies if b["id"] in c["areas"]]
        co_links = "".join(f'<li><a href="{P.co(c["slug"])}">{P.logo(c)}<span>{E(c["name"])}</span>{icon("arrow-r")}</a></li>' for c in cos)
        panels.append(f"""<article class="bpanel{" is-active" if on else ""}" id="biz-{b["id"]}" role="tabpanel" aria-labelledby="tab-{b["id"]}" data-panel="{b["id"]}">
  <div class="bpanel__img"><img src="{P.img(b["img"])}" alt="" loading="lazy"></div>
  <div class="bpanel__body">
    <h3>{E(b["title"])}</h3>
    <p class="bpanel__text">{E(b["text"])}</p>
    <p class="bpanel__label">{P.t("group_companies")}</p>
    <ul class="bpanel__cos">{co_links}</ul>
  </div>
</article>""")

    cards = "".join(f"""<li class="reveal" style="--d:{i % 4}"><a class="ccard" href="{P.co(c["slug"])}">
  <span class="ccard__media" style="view-transition-name: co-{c["slug"]}"><img src="{P.img(c["cover"])}" alt="" loading="lazy"></span>
  <span class="ccard__body">{P.logo(c, "logo-tile ccard__logo")}
    <span class="ccard__tags">{E(P.areas_of(c))}</span>
    <span class="ccard__name">{E(c["name"])}</span>
    <span class="ccard__tag">{E(c["tagline"])}</span>
    <span class="ccard__foot"><span>{icon("pin")}{E(c["region"])}</span><span class="ccard__go">{icon("arrow-r")}</span></span>
  </span>
</a></li>""" for i, c in enumerate(d.companies))

    chips = "".join(f'<button type="button" class="chip" data-area="{k}"><i class="dot dot--{k}"></i>{E(v)}</button>'
                    for k, v in d.areas.items())
    rows = "".join(project_row(P, p) for p in d.projects)
    fam_tabs = "".join(f'<button type="button" class="tab" data-family="{k}">{E(v)}</button>' for k, v in d.families.items())
    products = "".join(product_card(P, p, i) for i, p in enumerate(d.products))
    topic_html = "".join(f'<label class="radio"><input type="radio" name="topic" value="{k}"{" checked" if i == 0 else ""}><span>{E(v)}</span></label>'
                         for i, (k, v) in enumerate(P.t("topics").items()))
    co_opts = "".join(f'<option value="{c["slug"]}">{E(c["name"])}</option>' for c in d.companies)
    site_meta = {k: {"name": v["name"], "province": v["province"], "coord": P.coord(v["lat"], v["lon"])} for k, v in d.sites.items()}
    contact_cards = [
        ("mail", P.t("cc_general"), f'<span dir="ltr">{SITE["email"]}</span>', f'href="mailto:{SITE["email"]}"'),
        ("box", P.t("cc_sales"), P.t("cc_sales_d"), 'href="#contact" data-topic="products"'),
        ("chart", P.t("cc_ir"), P.t("cc_ir_d"), 'href="#contact" data-topic="investment"'),
        ("people", P.t("careers"), P.t("cc_careers_d"), 'href="#contact" data-topic="careers"'),
    ]
    ccards = "".join(f'<li><a {attrs}><span class="ibox">{icon(ic)}</span><span><b>{t}</b><small>{desc}</small></span></a></li>'
                     for ic, t, desc, attrs in contact_cards)
    n_proj, n_sites, n_prov = len(d.projects), len(d.sites), len(EN.HIGHLIGHT_PROVINCES)

    def carousel_ui(label):
        return (f'<div class="carousel__ui"><span class="carousel__bar" aria-hidden="true"><i></i></span>'
                f'<button type="button" class="carousel__btn" data-prev aria-label="{E(P.t("prev_slide"))} · {E(label)}">{icon("arrow-l")}</button>'
                f'<button type="button" class="carousel__btn" data-next aria-label="{E(P.t("next_slide"))} · {E(label)}">{icon("arrow-r")}</button></div>')

    jsonld = {
        "@context": "https://schema.org", "@type": "Organization", "name": P.t("holding"),
        "alternateName": UI["fa" if lang == "en" else "en"]["holding"], "inLanguage": lang,
        "url": SITE["url"], "logo": SITE["url"] + "/assets/img/brand/logo.png", "email": SITE["email"],
        "subOrganization": [{"@type": "Organization", "name": c["name"],
                             "url": f'{SITE["url"]}/{P.pre}companies/{c["slug"]}.html'} for c in d.companies],
    }

    body = f"""
<section class="hero night" id="top" data-slider aria-roledescription="carousel" aria-label="{E(P.t("slideshow"))}">
  <div class="hero__slides">{slides}</div>
  <div class="hero__shade" aria-hidden="true"></div>
  <div class="wrap hero__in">
    <h1 class="hero__kicker intro" style="--i:0">{P.t("hero_eyebrow")}</h1>
    <div class="hero__texts intro" style="--i:1">
      {"".join(texts)}
    </div>
  </div>
  <div class="hero__bar intro" style="--i:3">
    <div class="wrap hero__nav">
      <div class="hero__tabs" style="--count:{n_slides}" role="group" aria-label="{E(P.t("slideshow"))}">{tabs}</div>
      <div class="hero__ctrl">
        <button type="button" class="hero__btn" data-slide-prev aria-label="{E(P.t("prev_slide"))}">{icon("arrow-l")}</button>
        <button type="button" class="hero__btn" data-slide-pause aria-pressed="false" aria-label="{E(P.t("pause"))}" data-pause="{E(P.t("pause"))}" data-play="{E(P.t("play"))}">{pause_ico}</button>
        <button type="button" class="hero__btn" data-slide-next aria-label="{E(P.t("next_slide"))}">{icon("arrow-r")}</button>
      </div>
    </div>
  </div>
</section>

<section class="figs" aria-label="{E(P.t("glance_label"))}">
  <div class="wrap"><ul class="figs__list" style="--count:{len(d.stats)}">{stats}</ul></div>
</section>

<section class="section about" id="about">
  <div class="wrap">
    <div class="about__grid">
      <div class="about__head">
        <p class="eyebrow reveal">{P.t("about_mabna")}</p>
        <h2 class="reveal">{P.h("about_h2")}</h2>
        <div class="about__word reveal"><span lang="fa">{P.t("word_big")}</span><p>{P.t("word_def")}</p></div>
      </div>
      <div class="about__body">
        <p class="lead reveal">{P.t("about_lead")}</p>
        <p class="reveal">{P.t("about_p")}</p>
        <p class="reveal"><a class="link" href="#companies">{P.t("our_companies")} {ARROW}</a></p>
      </div>
    </div>
    <ul class="pillars" style="--count:{min(len(d.pillars), 4)}">{pillars}</ul>
  </div>
</section>

<section class="section biz" id="businesses">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow reveal">{P.t("biz_areas")}</p><h2 class="reveal">{P.h("biz_h2")}</h2></div>
      <p class="sechead__aside reveal">{P.t("biz_aside")}</p>
    </div>
    <div class="btabs reveal" role="tablist" aria-label="{E(P.t("biz_areas"))}" data-tabs>{"".join(steps)}</div>
    <div class="biz__panels">{"".join(panels)}</div>
  </div>
</section>

<section class="section cos" id="companies">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow reveal">{P.t("our_companies")}</p><h2 class="reveal">{P.h("cos_h2")}</h2></div>
      <p class="sechead__aside reveal">{P.t("cos_aside")}</p>
    </div>
    <div class="carousel" data-carousel>
      <ul class="cgrid" data-track>
        {cards}
        <li class="reveal" style="--d:3"><a class="ccard ccard--cta" href="#contact" data-topic="partnerships">
          <span class="eyebrow eyebrow--light">{P.t("partnerships")}</span>
          <span class="ccard__name">{P.h("cta_h")}</span>
          <span class="ccard__tag">{P.t("cta_p")}</span>
          <span class="link link--light">{P.t("get_in_touch")} {ARROW}</span>
        </a></li>
      </ul>
      {carousel_ui(P.t("companies"))}
    </div>
  </div>
</section>

<section class="section products" id="products">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow reveal">{P.t("products")}</p><h2 class="reveal">{P.h("prod_h2")}</h2></div>
      <p class="sechead__aside reveal">{P.t("prod_aside")}</p>
    </div>
    <div class="tabs reveal" role="group" aria-label="{E(P.t("filter_products"))}"><button type="button" class="tab is-active" data-family="all">{P.t("all_products")}</button>{fam_tabs}</div>
    <div class="carousel carousel--products" data-carousel>
      <ul class="pgrid" data-pgrid data-track>{products}</ul>
      {carousel_ui(P.t("products"))}
    </div>
    <p class="products__note">{P.t("specs_v")}</p>
  </div>
</section>

<section class="feature night" aria-label="{E(P.t("featured"))}">
  <div class="feature__img">{P.pic("business/energy-wide.webp", P.t("feat_alt"), extra=' loading="lazy"')}</div>
  <div class="wrap feature__in">
    <div class="feature__card reveal">
      <p class="eyebrow eyebrow--light">{P.t("featured")}</p>
      <h2>{P.h("feat_h2")}</h2>
      <p>{P.t("feat_p")}</p>
      <dl class="feature__facts">
        <div><dt>{P.t("location")}</dt><dd>{P.t("feat_loc")}</dd></div>
        <div><dt>{P.t("company")}</dt><dd>{P.t("feat_co")}</dd></div>
        <div><dt>{P.t("scope")}</dt><dd>{P.t("feat_scope")}</dd></div>
      </dl>
      <a class="btn btn--accent" href="{P.co("talayeh-afrooz-tirana")}">{P.t("discover_project")} {ARROW}</a>
    </div>
  </div>
</section>

<section class="section atlas night" id="projects">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow eyebrow--light reveal">{P.t("atlas")}</p><h2 class="reveal">{P.h("where_h2")}</h2></div>
      <ul class="atlas__kpis reveal">
        <li><b>{P.n(n_proj)}</b><span>{P.t("k_projects")}</span></li>
        <li><b>{P.n(n_sites)}</b><span>{P.t("k_sites")}</span></li>
        <li><b>{P.n(n_prov)}</b><span>{P.t("k_provinces")}</span></li>
      </ul>
    </div>
    <div class="atlas__filters reveal" role="group" aria-label="{E(P.t("filter_area"))}">
      <button type="button" class="chip is-active" data-area="all">{P.t("all_projects")}</button>{chips}
    </div>
    <div class="atlas__grid">
      <div class="atlas__map reveal" data-atlas>
        {map_svg(P)}
        <div class="maptip" data-maptip hidden></div>
        <p class="atlas__note">{P.t("map_note")}</p>
      </div>
      <div class="atlas__panel">
        <div class="atlas__ph">
          <div><p class="eyebrow eyebrow--light" data-panel-kicker>{P.t("all_sites")}</p><h3 data-panel-title>{P.t("all_projects")}</h3><p class="atlas__coord" data-panel-coord>{P.ui["js"]["across"].format(n=P.count(n_proj))}</p></div>
          <button type="button" class="btn btn--sm btn--outline" data-reset hidden>{P.t("show_all")}</button>
        </div>
        <ul class="prows" data-prows>{rows}</ul>
        <p class="atlas__empty" data-empty hidden>{P.t("no_match")}</p>
      </div>
    </div>
  </div>
  <script type="application/json" id="site-data">{json.dumps(site_meta, ensure_ascii=False)}</script>
</section>

<section class="section duo" id="responsibility" aria-label="{E(P.t("innov"))} · {E(P.t("sustainability"))}">
  <div class="wrap duo__grid">
    <article class="duo__item reveal" id="innovation">
      <div class="duo__img"><img src="{P.img("business/industrial-wide.webp")}" alt="{E(P.t("innov_alt"))}" loading="lazy"></div>
      <p class="eyebrow">{P.t("innov")}</p>
      <h2>{P.h("innov_h2")}</h2>
      <p class="duo__p">{P.t("innov_p")}</p>
      <ul class="ticks">
        <li>{icon("factory")}<span>{P.t("tick1")}</span></li>
        <li>{icon("atom")}<span>{P.t("tick2")}</span></li>
        <li>{icon("check")}<span>{P.t("tick3")}</span></li>
      </ul>
      <div class="duo__links">
        <a class="link" href="{P.co("ferro-poulad-alborz")}">{E(d.company["ferro-poulad-alborz"]["name"])} {ARROW}</a>
        <a class="link" href="{P.co("arna-nano-faravar")}">{E(d.company["arna-nano-faravar"]["name"])} {ARROW}</a>
      </div>
    </article>
    <article class="duo__item reveal" style="--d:1">
      <div class="duo__img"><img src="{P.img("hero/saffron-agri.webp")}" alt="{E(P.t("resp_alt"))}" loading="lazy"></div>
      <p class="eyebrow">{P.t("sustainability")}</p>
      <h2>{P.h("resp_h2")}</h2>
      <p class="duo__p">{P.t("resp_p")}</p>
      <ul class="ticks">
        <li>{icon("cap")}<span><b>{P.t("edu")}.</b> {P.t("edu_p")}</span></li>
        <li>{icon("leaf")}<span><b>{P.t("env")}.</b> {P.t("env_p")}</span></li>
        <li>{icon("people")}<span><b>{P.t("local")}.</b> {P.t("local_p")}</span></li>
      </ul>
    </article>
  </div>
</section>

<section class="section contact" id="contact">
  <div class="wrap contact__in">
    <div class="contact__copy">
      <p class="eyebrow reveal">{P.t("contact")}</p>
      <h2 class="reveal">{P.h("contact_h2")}</h2>
      <p class="reveal">{P.t("contact_p")}</p>
      <ul class="contact__cards reveal">{ccards}</ul>
    </div>
    <form class="form reveal" data-contact data-email="{SITE["email"]}" novalidate>
      <p class="form__title">{P.t("form_title")}</p>
      <fieldset class="form__topics"><legend>{P.t("writing_about")}</legend>{topic_html}</fieldset>
      <div class="form__row">
        <label class="field"><span class="field__l">{P.t("f_name")} *</span><input name="name" required autocomplete="name"></label>
        <label class="field"><span class="field__l">{P.t("f_email")} *</span><input name="email" type="email" required autocomplete="email" dir="ltr"></label>
      </div>
      <div class="form__row">
        <label class="field"><span class="field__l">{P.t("f_org")}</span><input name="org" autocomplete="organization"></label>
        <label class="field field--select"><span class="field__l">{P.t("f_to")}</span><select name="company"><option value="">{P.t("holding")}</option>{co_opts}</select></label>
      </div>
      <label class="field"><span class="field__l">{P.t("f_msg")} *</span><textarea name="message" rows="5" required></textarea></label>
      <div class="form__foot">
        <button class="btn btn--accent" type="submit">{P.t("send")} {ARROW}</button>
        <p class="form__note" data-form-note aria-live="polite"></p>
      </div>
    </form>
  </div>
</section>
"""
    first = d.hero[0]["img"]
    extra = (f'<link rel="preload" as="image" href="{P.img(first)}" media="(min-width: 641px), (orientation: landscape)">\n'
             f'<link rel="preload" as="image" href="{P.img("m/" + os.path.basename(first))}" media="(max-width: 640px) and (orientation: portrait)">\n'
             f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>\n')
    return head(P, P.t("home_title"), P.t("home_desc"), extra) + header(P, True) + body + footer(P)


# ------------------------------------------------------------------ company
def balanced_lines(name):
    """Split a long name into two lines of similar length, at a word boundary."""
    w = name.split(" ")
    k = min(range(1, len(w)), key=lambda i: abs(len(" ".join(w[:i])) - len(" ".join(w[i:]))), default=0)
    return [" ".join(w[:k]), " ".join(w[k:])] if k else [name]


def build_company(lang, i, slug):
    P = Page(lang, f"companies/{slug}.html")
    d = P.d
    c = d.company[slug]
    nxt = d.companies[(i + 1) % len(d.companies)]
    prv = d.companies[i - 1]
    projs = [p for p in d.projects if p["company"] == slug]
    prods = [(k, p) for k, p in enumerate(d.products) if p["company"] == slug]
    site_ids = sorted({p["site"] for p in projs})
    sep = P.ui["js"]["sep"]
    about = "".join(f'<p class="reveal">{E(t)}</p>' for t in c["about"])
    caps = "".join(f"""<li class="pillar reveal" style="--d:{k}">
  <span class="ibox">{icon(ic)}</span>
  <h3>{E(t)}</h3><p>{E(desc)}</p>
</li>""" for k, (ic, t, desc) in enumerate(c["activities"]))
    gallery = "".join(f"""<figure class="gal__item reveal" style="--d:{k}">
  <span class="gal__img"><img src="{P.img(EN.GALLERY_IMG[n])}" alt="" loading="lazy"></span><figcaption>{E(d.panels[n])}</figcaption></figure>"""
                      for k, n in enumerate(c["panels"]))

    sub = [(P.t("overview"), "#overview"), (P.t("capabilities"), "#capabilities"), (P.t("value_chain"), "#chain")]
    if projs:
        sub.append((P.t("projects"), "#co-projects"))
    if prods:
        sub.append((P.t("products"), "#co-products"))
    sub.append((P.t("contact"), "#co-contact"))
    subnav = "".join(f'<a href="{a}">{n}</a>' for n, a in sub)

    proj_html = ""
    if projs:
        cards = "".join(project_row(P, p) for p in projs)
        sites_txt = " · ".join(f'{d.sites[s]["name"]}: {P.coord(d.sites[s]["lat"], d.sites[s]["lon"])}' for s in site_ids)
        proj_html = f"""<section class="section night coproj" id="co-projects">
  <div class="wrap">
    <div class="sechead"><div><p class="eyebrow eyebrow--light reveal">{P.t("on_ground")}</p><h2 class="reveal">{P.t("projects")}</h2></div>
    <a class="link link--light reveal" href="{P.home("#projects")}">{P.t("full_atlas")} {ARROW}</a></div>
    <div class="coproj__grid">
      <div class="coproj__map reveal">{map_svg(P, site_ids, False, crop_for(site_ids), P.t("loc_of", name=c["name"]))}<p class="atlas__note">{E(sites_txt)}</p></div>
      <ul class="prows prows--static">{cards}</ul>
    </div>
  </div>
</section>"""

    prod_html = ""
    if prods:
        prod_html = f"""<section class="section products" id="co-products">
  <div class="wrap">
    <div class="sechead"><div><p class="eyebrow reveal">{P.t("portfolio_p")}</p><h2 class="reveal">{P.t("products")}</h2></div>
    <a class="link reveal" href="{P.home("#products")}">{P.t("all_group_products")} {ARROW}</a></div>
    <ul class="pgrid pgrid--few">{"".join(product_card(P, p, k) for k, p in prods)}</ul>
  </div>
</section>"""

    facts = [(P.t("f_area"), P.areas_of(c)), (P.t("f_region"), c["region"]),
             (P.t("projects"), P.n(len(projs)) if projs else P.t("group_wide")),
             (P.t("products"), P.n(len(prods)) if prods else P.t("on_request"))]
    facts_html = "".join(f'<div><dt>{E(k)}</dt><dd>{E(v)}</dd></div>' for k, v in facts)
    glance = [(P.t("parent"), P.t("holding")), (P.t("key_acts"), sep.join(t for _, t, _ in c["activities"]))]
    if prods:
        glance.append((P.t("main_products"), sep.join(p["name"] for _, p in prods)))
    if site_ids:
        glance.append((P.t("sites"), sep.join(d.sites[s]["name"] for s in site_ids)))
    glance_html = "".join(f'<div><dt>{E(k)}</dt><dd>{E(v)}</dd></div>' for k, v in glance)
    name_lines = balanced_lines(c["name"]) if len(c["name"]) > 16 else [c["name"]]

    body = f"""
<section class="chero night">
  <div class="chero__media" style="view-transition-name: co-{c["slug"]}">{P.pic(c["cover"], cls="chero__img")}</div>
  <div class="chero__shade" aria-hidden="true"></div>
  <div class="wrap chero__in"><div class="chero__copy">
    <nav class="crumbs intro" style="--i:0" aria-label="{E(P.t("crumbs"))}"><a href="{P.home()}">{P.t("home")}</a>{icon("chev-r")}<a href="{P.home("#companies")}">{P.t("companies")}</a>{icon("chev-r")}<span aria-current="page">{E(c["name"])}</span></nav>
    <div class="chero__brand intro" style="--i:1">{P.logo(c, "logo-tile logo-tile--lg", P.t("logo_of", name=c["name"]))}</div>
    <p class="eyebrow eyebrow--light intro" style="--i:1">{E(P.areas_of(c))}</p>
    <h1 class="display display--co">{lines([E(x) for x in name_lines])}</h1>
    <p class="chero__tag intro" style="--i:4">{E(c["tagline"])}</p>
    <div class="hero__cta intro" style="--i:5">
      <a class="btn btn--accent" href="#co-contact">{P.t("contact_company")} {ARROW}</a>
      <a class="btn btn--outline" href="#overview">{P.t("company_overview")}</a>
    </div>
  </div></div>
</section>
<div class="wrap facts-wrap"><dl class="facts intro" style="--i:6">{facts_html}</dl></div>

<nav class="subnav" aria-label="{E(P.t("on_page"))}" data-subnav>
  <div class="wrap subnav__in"><span class="subnav__name">{E(c["name"])}</span><div class="subnav__links">{subnav}</div>
  <a class="subnav__next" href="{P.co(nxt["slug"])}">{P.t("next_company")} {ARROW}</a></div>
</nav>

<section class="section overview" id="overview">
  <div class="wrap overview__grid">
    <div class="overview__main">
      <p class="eyebrow reveal">{P.t("overview")}</p>
      <h2 class="overview__lead reveal">{E(c["lead"])}</h2>
      <p class="lead reveal">{E(c["intro"])}</p>
      {about}
    </div>
    <aside class="glance reveal" aria-label="{E(P.t("at_glance"))}">
      <p class="glance__h">{P.t("at_glance")}</p>
      <dl>{glance_html}</dl>
      <a class="btn btn--accent btn--block" href="#co-contact">{P.t("get_in_touch")} {ARROW}</a>
    </aside>
  </div>
</section>

<section class="section caps" id="capabilities">
  <div class="wrap">
    <div class="sechead"><div><p class="eyebrow reveal">{P.t("capabilities")}</p><h2 class="reveal">{P.h("what_we_do")}</h2></div></div>
    <ol class="pillars pillars--4" style="--count:{min(len(c["activities"]), 4)}">{caps}</ol>
  </div>
</section>

<section class="section gal" aria-label="{E(P.t("gallery"))}">
  <div class="wrap">
    <div class="gal__grid">{gallery}</div>
    <p class="statement reveal">{E(c["quote"])}</p>
  </div>
</section>

<section class="section cchain" id="chain">
  <div class="wrap">
    <div class="sechead"><div><p class="eyebrow reveal">{P.t("position")}</p><h2 class="reveal">{P.h("chain_h2")}</h2></div>
    <p class="sechead__aside reveal">{E(P.t("chain_aside", name=c["name"]))}</p></div>
    <ol class="vchain vchain--static reveal" style="--n:{len(d.businesses)}">{chain_static(P, c)}</ol>
  </div>
</section>

{proj_html}
{prod_html}

<section class="cocta night" id="co-contact">
  <div class="wrap cocta__in">
    <div>
      <p class="eyebrow eyebrow--light reveal">{P.t("work_with_us")}</p>
      <h2 class="reveal">{E(P.t("talk_to", name=c["name"]))}</h2>
      <p class="reveal">{P.t("talk_p")}</p>
    </div>
    <div class="cocta__actions reveal">
      <a class="btn btn--accent" href="{P.home("#contact")}" data-topic="general" data-company="{slug}">{P.t("get_in_touch")} {ARROW}</a>
      <a class="btn btn--outline" href="{P.home("#companies")}">{P.t("all_group_companies")}</a>
    </div>
  </div>
</section>

<nav class="nextco" aria-label="{E(P.t("more_companies"))}">
  <a class="nextco__prev" href="{P.co(prv["slug"])}">
    <img src="{P.img(prv["cover"])}" alt="" loading="lazy">
    <span class="nextco__k">{icon("arrow-l")} {P.t("prev_company")}</span><span class="nextco__name">{E(prv["name"])}</span>
  </a>
  <a class="nextco__next" href="{P.co(nxt["slug"])}">
    <img src="{P.img(nxt["cover"])}" alt="" loading="lazy" style="view-transition-name: co-{nxt["slug"]}">
    <span class="nextco__k">{P.t("next_company")} {ARROW}</span><span class="nextco__name">{E(nxt["name"])}</span>
  </a>
</nav>
"""
    title = f"{c['name']} | {P.t('holding')}"
    return head(P, title, c["intro"]) + header(P, False) + body + footer(P, bool(prods))


def build_404():
    P = Page("en", "404.html", base="/")
    fa = UI["fa"]
    body = f"""
<section class="nf night">
  <div class="wrap nf__in">
    <p class="eyebrow eyebrow--light">Error 404</p>
    <h1 class="display">{lines(P.t("nf_lines"))}</h1>
    <p class="hero__lead intro" style="--i:3">{P.t("nf_p")}</p>
    <p class="hero__lead nf__fa intro" style="--i:3" lang="fa" dir="rtl">{fa["nf_p"]}</p>
    <div class="hero__cta intro" style="--i:4">
      <a class="btn btn--accent" href="/index.html">{P.t("back_home")} {ARROW}</a>
      <a class="btn btn--outline" href="/fa/index.html" lang="fa">{fa["back_home"]}</a>
    </div>
  </div>
</section>"""
    fa_font = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400..600'
               '&display=swap">\n')
    return (head(P, "Page not found | MABNA Holding", "Page not found.", fa_font, alternates=False)
            + header(P, False) + body + footer(P, False))


def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", path)


if __name__ == "__main__":
    for lang in LANGS:
        pre = "fa/" if lang == "fa" else ""
        write(f"{pre}index.html", build_home(lang))
        for i, c in enumerate(EN.COMPANIES):
            write(f"{pre}companies/{c['slug']}.html", build_company(lang, i, c["slug"]))
    # pages of companies that were removed from the content
    for pre in ("", "fa/"):
        folder = os.path.join(ROOT, pre, "companies")
        keep = {c["slug"] + ".html" for c in EN.COMPANIES}
        for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
            if name.endswith(".html") and name not in keep:
                os.remove(os.path.join(folder, name))
                print("removed", pre + "companies/" + name)
    write("404.html", build_404())
    pages = [""] + [f"companies/{c['slug']}.html" for c in EN.COMPANIES]
    urls = "".join(
        f"  <url><loc>{SITE['url']}/{pre}{u}</loc>"
        f'<xhtml:link rel="alternate" hreflang="en" href="{SITE["url"]}/{u}"/>'
        f'<xhtml:link rel="alternate" hreflang="fa" href="{SITE["url"]}/fa/{u}"/></url>\n'
        for pre in ("", "fa/") for u in pages)
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: {SITE['url']}/sitemap.xml\n")
    # What the admin page needs to know about the build: icons and map provinces.
    write("admin/meta.json", json.dumps({
        "icons": {k: v for k, v in ICONS.items()},
        "provinces": sorted(p["name"] for p in MAP["provinces"]),
    }, ensure_ascii=False))
