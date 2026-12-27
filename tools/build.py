"""Generate the static site in English (default) and Persian.

Usage: python3 tools/build.py
Inputs:  tools/content.py (English content), tools/content_fa.py (Persian content),
         tools/i18n.py (interface strings), tools/map_data.json
Outputs: index.html, companies/*.html          English, left to right
         fa/index.html, fa/companies/*.html    Persian, right to left
         404.html, sitemap.xml, robots.txt
"""
import datetime
import html
import json
import os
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

# ------------------------------------------------------------------ icons
ICONS = {
    "arrow-r": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow-l": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    "arrow-ur": '<path d="M7 17L17 7M8 7h9v9"/>',
    "chev": '<path d="M6 9l6 6 6-6"/>',
    "chev-r": '<path d="M9 6l6 6-6 6"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "pin": '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    "ship": '<path d="M3 16l2.5 5h13L21 16M5 16V9h14v7M9 9V5h6v4M12 2v3"/>',
    "layers": '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
    "bolt": '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    "check": '<path d="M20 6L9 17l-5-5"/>',
    "factory": '<path d="M3 21V10l6 4v-4l6 4V4h6v17H3z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
    "circle": '<circle cx="12" cy="12" r="9"/><path d="M8.5 9.5a4 4 0 0 1 4-3"/>',
    "tool": '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z"/>',
    "mountain": '<path d="M2 20l7-12 4 6 3-4 6 10H2z"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    "people": '<circle cx="9" cy="7" r="4"/><path d="M2 21v-1a7 7 0 0 1 14 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a7 7 0 0 0-4-6.3"/>',
    "atom": '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    "flask": '<path d="M9 3h6M10 3v6L4.2 19a1.5 1.5 0 0 0 1.3 2h13a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10"/>',
    "arrow": '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    "flame": '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-9-1 2-2 3-4 3 0-2-1-4-2-6-1 4-4 7-4 12a7 7 0 0 0 7 7z"/>',
    "leaf": '<path d="M5 21c0-9 6-15 16-16-1 10-7 16-16 16z"/><path d="M5 21l8-8"/>',
    "cap": '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    "link": '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    "shield": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    "briefcase": '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    "chart": '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    "box": '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
}
DIRECTIONAL = {"arrow-r", "arrow-l", "arrow-ur", "chev-r"}  # mirrored on right-to-left pages


def icon(name, cls="ico"):
    if name in DIRECTIONAL:
        cls += " ico--dir"
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'


ARROW = icon("arrow-r")
FETCH_HIGH = ' fetchpriority="high"'


def lines(parts):
    return "".join(f'<span class="line"><span style="--i:{i}">{p}</span></span>' for i, p in enumerate(parts))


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
    return SimpleNamespace(
        stats=stats, businesses=businesses, business={b["id"]: b for b in businesses}, pillars=pillars,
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
        return (f'<span class="{cls}"><img src="{self.img("logos/" + c["slug"] + ".png")}" alt="{E(alt)}" '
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
FONTS = ("https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600"
         "&family=Inter:wght@400;500;600&family=Vazirmatn:wght@400;500;600;700;800&display=swap")


def head(P, title, desc, extra="", alternates=True):
    path = "" if P.path == "index.html" else P.path
    url_en, url_fa = f'{SITE["url"]}/{path}', f'{SITE["url"]}/fa/{path}'
    url = url_fa if P.rtl else url_en
    alt = (f'<link rel="alternate" hreflang="en" href="{url_en}">\n<link rel="alternate" hreflang="fa" href="{url_fa}">\n'
           f'<link rel="alternate" hreflang="x-default" href="{url_en}">\n') if alternates else ""
    js = dict(P.ui["js"], lang=P.lang)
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
<meta name="theme-color" content="#0b1e33">
<link rel="icon" type="image/png" href="{P.img("logos/mabna-mark.png")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="{P.base}assets/css/style.css">
<script>document.documentElement.classList.add('js');try{{var t=localStorage.getItem('mabna-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<script type="application/json" id="i18n">{json.dumps(js, ensure_ascii=False)}</script>
{extra}</head>
<body>
<a class="skip" href="#main">{P.t("skip")}</a>"""


def brand(P, cls="brand"):
    return f"""<a class="{cls}" href="{P.home()}" aria-label="{E(P.t("home_aria"))}">
      <img src="{P.img("logos/mabna-mark.png")}" alt="" width="36" height="32" class="brand__mark">
      <span class="brand__word">{P.t("brand_1")}<small>{P.t("brand_2")}</small></span>
    </a>"""


def lang_switch(P, cls="lang"):
    other = "en" if P.rtl else "fa"
    return (f'<a class="{cls}" href="{P.other()}" hreflang="{other}" lang="{other}" '
            f'aria-label="{E(P.t("switch_aria"))}" data-lang-switch>{icon("globe")}'
            f'<span class="lang__long">{P.t("switch_label")}</span><span class="lang__short">{P.t("switch_short")}</span></a>')


def nav_tail(P):
    return [(P.t("projects"), "#projects"), (P.t("products"), "#products"), (P.t("sustainability"), "#responsibility")]


def quick_links(P, h):
    return (f'<a href="{h}#contact" data-topic="investment">{P.t("investors")}</a>'
            f'<a href="{h}#contact" data-topic="careers">{P.t("careers")}</a>'
            f'<a href="{h}#contact" data-topic="media">{P.t("media")}</a>')


def header(P, home):
    h = "" if home else P.home()
    d = P.d
    biz = "".join(f"""<li><a href="{h}#biz-{b["id"]}"><span class="mega__n">{P.nn(i + 1)}</span>
      <span><b>{E(b["name"])}</b><small>{E(b["title"])}</small></span></a></li>""" for i, b in enumerate(d.businesses))
    cos = "".join(f"""<li><a href="{P.co(c["slug"])}">{P.logo(c)}
      <span><b>{E(c["name"])}</b><small>{E(P.areas_of(c))}</small></span></a></li>""" for c in d.companies)
    tail = "".join(f'<a class="nav__link" href="{h}{a}">{n}</a>' for n, a in nav_tail(P))
    chev = icon("chev", "ico nav__chev")
    big = ([(P.t("about"), "#about"), (P.t("biz_areas"), "#businesses"), (P.t("companies"), "#companies")]
           + nav_tail(P) + [(P.t("contact"), "#contact")])
    big_html = "".join(f'<li style="--i:{i}"><a href="{h}{a}"><span>{P.nn(i + 1)}</span>{n}</a></li>'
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
              <p class="mega__title">{P.t("seven_one")}</p>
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
                    [(P.t("about_group"), "#about"), (P.t("atlas"), "#projects"), (P.t("products"), "#products"),
                     (P.t("sustainability"), "#responsibility"), (P.t("contact_us"), "#contact")])
    pdata = {p["id"]: {
        "name": p["name"], "family": d.families[p["family"]], "form": p["form"], "text": p["text"],
        "uses": p["uses"], "company": d.company[p["company"]]["name"], "slug": p["company"],
        "href": P.co(p["company"]), "img": P.img(f"products/{p['id']}.webp"),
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
        <div><dt>{P.t("specs")}</dt><dd>{P.t("specs_v")}</dd></div>
      </dl>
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
      <p class="ftr__claim">{P.t("claim")}</p>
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
<script src="{P.base}assets/js/main.js" defer></script>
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
    return f"""<li class="pcard reveal" style="--d:{i % 4}" data-family="{p["family"]}">
  <button type="button" class="pcard__btn" data-product="{p["id"]}" aria-haspopup="dialog">
    <span class="pcard__img"><img src="{P.img("products/" + p["id"] + ".webp")}" alt="" loading="lazy" width="960" height="857"></span>
    <span class="pcard__body">
      <span class="pcard__fam">{E(P.d.families[p["family"]])}</span>
      <span class="pcard__name">{E(p["name"])}</span>
      <span class="pcard__co">{E(P.d.company[p["company"]]["name"])}</span>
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
    return "".join(f"""<li class="{"is-on" if b["id"] in c["areas"] else ""}"><span class="vchain__dot"></span><span class="vchain__n">{P.nn(k + 1)}</span><span class="vchain__verb">{E(b["verb"])}</span><span class="vchain__name">{E(b["name"])}</span></li>"""
                   for k, b in enumerate(P.d.businesses))


# ------------------------------------------------------------------ home
def build_home(lang):
    P = Page(lang, "index.html")
    d = P.d
    slides = "".join(
        f'<figure class="hero__slide{" is-active" if i == 0 else ""}" data-slide>'
        f'{P.pic(img, defer=i > 0, extra=(FETCH_HIGH if i == 0 else "") + " decoding=" + chr(34) + "async" + chr(34))}</figure>'
        for i, (bid, img) in enumerate(EN.HERO_SLIDES))
    tabs = "".join(
        f'<button type="button" class="hero__tab{" is-active" if i == 0 else ""}" data-slide-to="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
        f'<span class="hero__prog"><i></i></span><span class="hero__tabn">{P.nn(i + 1)}</span><span class="hero__tabl">{E(d.business[bid]["name"])}</span></button>'
        for i, (bid, img) in enumerate(EN.HERO_SLIDES))
    caps = "".join(
        f'<a class="hero__cap{" is-active" if i == 0 else ""}" href="#biz-{bid}" data-cap><span>{E(d.business[bid]["verb"])}</span>'
        f'<b>{E(d.business[bid]["title"])}</b><i>{P.t("learn_more")} {ARROW}</i></a>'
        for i, (bid, img) in enumerate(EN.HERO_SLIDES))

    stats = "".join(
        f'<li class="reveal" style="--d:{i}"><b><span data-count="{n}">{P.n(n)}</span><sup>{s}</sup></b><span>{E(lab)}</span></li>'
        for i, (n, s, lab) in enumerate(d.stats))
    pillars = "".join(f"""<li class="pillar reveal" style="--d:{i}">
  <span class="ibox">{icon(ic)}</span><h3>{E(t)}</h3><p>{E(txt)}</p>
</li>""" for i, (ic, t, txt) in enumerate(d.pillars))

    steps, panels = [], []
    for i, b in enumerate(d.businesses):
        on = i == 0
        steps.append(f"""<button type="button" class="vchain__step{" is-active" if on else ""}" role="tab" id="tab-{b["id"]}" aria-controls="biz-{b["id"]}" aria-selected="{"true" if on else "false"}" tabindex="{0 if on else -1}" data-tab="{b["id"]}" style="--k:{i}">
  <span class="vchain__dot"></span><span class="vchain__n">{P.nn(i + 1)}</span><span class="vchain__verb">{E(b["verb"])}</span><span class="vchain__name">{E(b["name"])}</span>
</button>""")
        cos = [c for c in d.companies if b["id"] in c["areas"]]
        co_links = "".join(f'<li><a href="{P.co(c["slug"])}">{P.logo(c)}<span>{E(c["name"])}</span>{icon("arrow-r")}</a></li>' for c in cos)
        panels.append(f"""<article class="bpanel{" is-active" if on else ""}" id="biz-{b["id"]}" role="tabpanel" aria-labelledby="tab-{b["id"]}" data-panel="{b["id"]}">
  <div class="bpanel__img"><img src="{P.img(b["img"])}" alt="" loading="lazy"><span class="bpanel__num">{P.nn(i + 1)}</span></div>
  <div class="bpanel__body">
    <p class="eyebrow">{E(b["verb"])}</p>
    <h3>{E(b["name"])}</h3>
    <p class="bpanel__title">{E(b["title"])}</p>
    <p class="bpanel__text">{E(b["text"])}</p>
    <p class="bpanel__label">{P.t("group_companies")}</p>
    <ul class="bpanel__cos">{co_links}</ul>
  </div>
</article>""")

    cards = "".join(f"""<li class="reveal" style="--d:{i % 4}"><a class="ccard" href="{P.co(c["slug"])}">
  <span class="ccard__media"><img src="{P.img(c["cover"])}" alt="" loading="lazy"></span>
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

    jsonld = {
        "@context": "https://schema.org", "@type": "Organization", "name": P.t("holding"),
        "alternateName": UI["fa" if lang == "en" else "en"]["holding"], "inLanguage": lang,
        "url": SITE["url"], "logo": SITE["url"] + "/assets/img/logos/mabna-mark.png", "email": SITE["email"],
        "subOrganization": [{"@type": "Organization", "name": c["name"],
                             "url": f'{SITE["url"]}/{P.pre}companies/{c["slug"]}.html'} for c in d.companies],
    }

    body = f"""
<section class="hero night" id="top" data-slider>
  <div class="hero__slides">{slides}</div>
  <div class="hero__shade" aria-hidden="true"></div>
  <div class="wrap hero__in">
    <div class="hero__copy">
      <p class="eyebrow eyebrow--light intro" style="--i:0">{P.t("hero_eyebrow")}</p>
      <h1 class="display">{lines(P.t("hero_lines"))}</h1>
      <p class="hero__lead intro" style="--i:3">{P.t("hero_lead")}</p>
      <div class="hero__cta intro" style="--i:4">
        <a class="btn btn--accent" href="#about">{P.t("discover")} {ARROW}</a>
        <a class="btn btn--outline" href="#companies">{P.t("our_companies")}</a>
      </div>
    </div>
    <div class="hero__caps intro" style="--i:5">{caps}</div>
  </div>
  <div class="wrap hero__nav intro" style="--i:6">
    <div class="hero__tabs" role="group" aria-label="{E(P.t("slideshow"))}">{tabs}</div>
  </div>
</section>

<section class="section about" id="about">
  <div class="wrap">
    <div class="about__grid">
      <div>
        <p class="eyebrow reveal">{P.t("about_mabna")}</p>
        <h2 class="reveal">{P.t("about_h2")}</h2>
      </div>
      <div class="about__body">
        <p class="lead reveal">{P.t("about_lead")}</p>
        <p class="reveal">{P.t("about_p")}</p>
        <div class="about__word reveal"><span lang="fa">{P.t("word_big")}</span><p>{P.t("word_def")}</p></div>
      </div>
    </div>
    <ul class="pillars">{pillars}</ul>
    <div class="kpis reveal">
      <p class="kpis__label">{P.t("glance_label")}</p>
      <ul class="kpis__list">{stats}</ul>
    </div>
  </div>
</section>

<section class="section biz" id="businesses">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow reveal">{P.t("biz_areas")}</p><h2 class="reveal">{P.t("biz_h2")}</h2></div>
      <p class="sechead__aside reveal">{P.t("biz_aside")}</p>
    </div>
    <div class="vchain reveal" role="tablist" aria-label="{E(P.t("biz_areas"))}" data-tabs>{"".join(steps)}</div>
    <div class="biz__panels">{"".join(panels)}</div>
  </div>
</section>

<section class="section cos" id="companies">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow reveal">{P.t("our_companies")}</p><h2 class="reveal">{P.t("cos_h2")}</h2></div>
      <p class="sechead__aside reveal">{P.t("cos_aside")}</p>
    </div>
    <ul class="cgrid">
      {cards}
      <li class="reveal" style="--d:3"><a class="ccard ccard--cta" href="#contact" data-topic="partnerships">
        <span class="eyebrow eyebrow--light">{P.t("partnerships")}</span>
        <span class="ccard__name">{P.t("cta_h")}</span>
        <span class="ccard__tag">{P.t("cta_p")}</span>
        <span class="link link--light">{P.t("get_in_touch")} {ARROW}</span>
      </a></li>
    </ul>
  </div>
</section>

<section class="feature night" aria-label="{E(P.t("featured"))}">
  <div class="feature__img" data-parallax-img>{P.pic("business/energy-wide.webp", P.t("feat_alt"), extra=' loading="lazy"')}</div>
  <div class="wrap feature__in">
    <div class="feature__card reveal">
      <p class="eyebrow eyebrow--light">{P.t("featured")}</p>
      <h2>{P.t("feat_h2")}</h2>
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
      <div><p class="eyebrow eyebrow--light reveal">{P.t("atlas")}</p><h2 class="reveal">{P.t("where_h2")}</h2></div>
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

<section class="section split" aria-label="{E(P.t("innov_aria"))}">
  <div class="wrap split__in">
    <div class="split__media reveal"><img src="{P.img("business/industrial-wide.webp")}" alt="{E(P.t("innov_alt"))}" loading="lazy"></div>
    <div class="split__copy">
      <p class="eyebrow reveal">{P.t("innov")}</p>
      <h2 class="reveal">{P.t("innov_h2")}</h2>
      <p class="reveal">{P.t("innov_p")}</p>
      <ul class="ticks">
        <li class="reveal"><span class="ibox">{icon("factory")}</span><span>{P.t("tick1")}</span></li>
        <li class="reveal"><span class="ibox">{icon("atom")}</span><span>{P.t("tick2")}</span></li>
        <li class="reveal"><span class="ibox">{icon("arrow")}</span><span>{P.t("tick3")}</span></li>
      </ul>
      <div class="split__links reveal">
        <a class="link" href="{P.co("ferro-poulad-alborz")}">{E(d.company["ferro-poulad-alborz"]["name"])} {ARROW}</a>
        <a class="link" href="{P.co("arna-nano-faravar")}">{E(d.company["arna-nano-faravar"]["name"])} {ARROW}</a>
      </div>
    </div>
  </div>
</section>

<section class="section products" id="products">
  <div class="wrap">
    <div class="sechead">
      <div><p class="eyebrow reveal">{P.t("products")}</p><h2 class="reveal">{P.t("prod_h2")}</h2></div>
      <p class="sechead__aside reveal">{P.t("prod_aside")}</p>
    </div>
    <div class="tabs reveal" role="group" aria-label="{E(P.t("filter_products"))}"><button type="button" class="tab is-active" data-family="all">{P.t("all_products")}</button>{fam_tabs}</div>
    <ul class="pgrid" data-pgrid>{products}</ul>
  </div>
</section>

<section class="section resp" id="responsibility">
  <div class="wrap resp__grid">
    <div class="resp__media reveal">
      <img src="{P.img("hero/saffron-agri.webp")}" alt="{E(P.t("resp_alt"))}" loading="lazy">
      <div class="resp__stat"><b data-count="12">{P.n(12)}</b><span>{P.t("resp_stat")}</span></div>
    </div>
    <div class="resp__copy">
      <p class="eyebrow reveal">{P.t("sustainability")}</p>
      <h2 class="reveal">{P.t("resp_h2")}</h2>
      <p class="reveal">{P.t("resp_p")}</p>
      <ul class="resp__list">
        <li class="reveal"><span class="ibox">{icon("cap")}</span><div><h3>{P.t("edu")}</h3><p>{P.t("edu_p")}</p></div></li>
        <li class="reveal" style="--d:1"><span class="ibox">{icon("leaf")}</span><div><h3>{P.t("env")}</h3><p>{P.t("env_p")}</p></div></li>
        <li class="reveal" style="--d:2"><span class="ibox">{icon("people")}</span><div><h3>{P.t("local")}</h3><p>{P.t("local_p")}</p></div></li>
      </ul>
    </div>
  </div>
</section>

<section class="section contact" id="contact">
  <div class="wrap contact__in">
    <div class="contact__copy">
      <p class="eyebrow reveal">{P.t("contact")}</p>
      <h2 class="reveal">{P.t("contact_h2")}</h2>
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
    first = EN.HERO_SLIDES[0][1]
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
  <span class="ibox">{icon(ic)}</span><span class="pillar__n">{P.nn(k + 1)}</span>
  <h3>{E(t)}</h3><p>{E(desc)}</p>
</li>""" for k, (ic, t, desc) in enumerate(c["activities"]))
    gallery = "".join(f"""<figure class="gal__item reveal" style="--d:{k}">
  <img src="{P.img("hero/" + n + ".webp")}" alt="" loading="lazy"><figcaption>{E(d.panels[n])}</figcaption></figure>"""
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
  <div class="chero__media">{P.pic(c["cover"], cls="chero__img")}</div>
  <div class="chero__shade" aria-hidden="true"></div>
  <div class="wrap chero__in">
    <nav class="crumbs intro" style="--i:0" aria-label="{E(P.t("crumbs"))}"><a href="{P.home()}">{P.t("home")}</a>{icon("chev-r")}<a href="{P.home("#companies")}">{P.t("companies")}</a>{icon("chev-r")}<span aria-current="page">{E(c["name"])}</span></nav>
    <div class="chero__brand intro" style="--i:1">{P.logo(c, "logo-tile logo-tile--lg", P.t("logo_of", name=c["name"]))}</div>
    <p class="eyebrow eyebrow--light intro" style="--i:1">{E(P.areas_of(c))}</p>
    <h1 class="display display--co">{lines([E(x) for x in name_lines])}</h1>
    <p class="chero__tag intro" style="--i:4">{E(c["tagline"])}</p>
    <div class="hero__cta intro" style="--i:5">
      <a class="btn btn--accent" href="#co-contact">{P.t("contact_company")} {ARROW}</a>
      <a class="btn btn--outline" href="#overview">{P.t("company_overview")}</a>
    </div>
  </div>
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
    <div class="sechead"><div><p class="eyebrow reveal">{P.t("capabilities")}</p><h2 class="reveal">{P.t("what_we_do")}</h2></div></div>
    <ol class="pillars pillars--4">{caps}</ol>
  </div>
</section>

<section class="section gal" aria-label="{E(P.t("gallery"))}">
  <div class="wrap">
    <div class="gal__grid">{gallery}</div>
    <blockquote class="quote reveal"><span class="quote__mark" aria-hidden="true">{P.t("qmark")}</span><p>{E(c["quote"])}</p><footer>{E(c["name"])}</footer></blockquote>
  </div>
</section>

<section class="section cchain" id="chain">
  <div class="wrap">
    <div class="sechead"><div><p class="eyebrow reveal">{P.t("position")}</p><h2 class="reveal">{P.t("chain_h2")}</h2></div>
    <p class="sechead__aside reveal">{E(P.t("chain_aside", name=c["name"]))}</p></div>
    <ol class="vchain vchain--static reveal">{chain_static(P, c)}</ol>
  </div>
</section>

{proj_html}
{prod_html}

<section class="cocta night" id="co-contact">
  <canvas class="topo" data-topo data-soft aria-hidden="true"></canvas>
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
    <span class="nextco__k">{icon("arrow-l")} {P.t("prev_company")}</span><span class="nextco__name">{E(prv["name"])}</span>
  </a>
  <a class="nextco__next" href="{P.co(nxt["slug"])}">
    <img src="{P.img(nxt["cover"])}" alt="" loading="lazy">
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
  <canvas class="topo" data-topo aria-hidden="true"></canvas>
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
    return (head(P, "Page not found | MABNA Holding", "Page not found.", alternates=False)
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
    write("404.html", build_404())
    pages = [""] + [f"companies/{c['slug']}.html" for c in EN.COMPANIES]
    urls = "".join(
        f"  <url><loc>{SITE['url']}/{pre}{u}</loc>"
        f'<xhtml:link rel="alternate" hreflang="en" href="{SITE["url"]}/{u}"/>'
        f'<xhtml:link rel="alternate" hreflang="fa" href="{SITE["url"]}/fa/{u}"/></url>\n'
        for pre in ("", "fa/") for u in pages)
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {SITE['url']}/sitemap.xml\n")
