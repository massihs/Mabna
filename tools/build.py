"""Generate the static site from tools/content.py and tools/map_data.json.

Usage: python3 tools/build.py
Outputs: index.html, companies/*.html, 404.html, sitemap.xml, robots.txt
"""
import html
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import (SITE, STATS, HERO_PANELS, BUSINESSES, FAMILIES, PRODUCTS,  # noqa: E402
                     AREA_LABELS, HIGHLIGHT_PROVINCES, SITES, PROJECTS, COMPANIES)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MAP = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "map_data.json")))
E = html.escape
COMPANY = {c["slug"]: c for c in COMPANIES}
BUSINESS = {b["id"]: b for b in BUSINESSES}
PANEL_LABEL = dict(HERO_PANELS)

# ------------------------------------------------------------------ icons
ICONS = {
    "arrow-r": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow-ur": '<path d="M7 17L17 7M8 7h9v9"/>',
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
    "moon": '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    "people": '<circle cx="9" cy="7" r="4"/><path d="M2 21v-1a7 7 0 0 1 14 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a7 7 0 0 0-4-6.3"/>',
    "atom": '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    "flask": '<path d="M9 3h6M10 3v6L4.2 19a1.5 1.5 0 0 0 1.3 2h13a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10"/>',
    "arrow": '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    "flame": '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-9-1 2-2 3-4 3 0-2-1-4-2-6-1 4-4 7-4 12a7 7 0 0 0 7 7z"/>',
    "leaf": '<path d="M5 21c0-9 6-15 16-16-1 10-7 16-16 16z"/><path d="M5 21l8-8"/>',
    "cap": '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    "contrast": '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
}


def icon(name, cls="ico"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'


ARROW = icon("arrow-r")


def words(text, cls="w"):
    return " ".join(f'<span class="{cls}">{E(w)}</span>' for w in text.split())


def lines(parts):
    return "".join(f'<span class="line"><span style="--i:{i}">{p}</span></span>' for i, p in enumerate(parts))


def proj(lat, lon):
    p = MAP["proj"]
    return ((lon - p["lon0"]) * p["cos"] * p["k"], (p["lat1"] - lat) * p["k"])


def coord(lat, lon):
    return f"{lat:.2f}°N {lon:.2f}°E"


# ------------------------------------------------------------------ chrome
FONTS = ("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1"
         "&family=Inter+Tight:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap")


def head(title, desc, base, path, extra=""):
    url = SITE["url"] + "/" + path
    return f"""<!doctype html>
<html lang="en" data-theme="auto">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MABNA Holding">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE["url"]}/assets/img/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d0e10">
<link rel="icon" type="image/png" href="{base}assets/img/logos/mabna-mark.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="{base}assets/css/style.css">
<script>document.documentElement.classList.add('js');try{{var t=localStorage.getItem('mabna-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
{extra}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="grain" aria-hidden="true"></div>"""


NAV = [("About", "#about"), ("Businesses", "#businesses"), ("Companies", "#companies"),
       ("Projects", "#projects"), ("Products", "#products"), ("Responsibility", "#responsibility")]


def header(base, home):
    h = "" if home else f"{base}index.html"
    nav = "".join(f'<a href="{h}{a}">{n}</a>' for n, a in NAV)
    big = "".join(f'<li style="--i:{i}"><a href="{h}{a}"><span class="mono">0{i + 1}</span>{n}</a></li>'
                  for i, (n, a) in enumerate(NAV + [("Contact", "#contact")]))
    cos = "".join(f'<li><a href="{base}companies/{c["slug"]}.html">{E(c["name"])}</a></li>' for c in COMPANIES)
    return f"""
<header class="hdr" data-header>
  <div class="hdr__in">
    <a class="brand" href="{base}index.html" aria-label="MABNA Holding, home">
      <img src="{base}assets/img/logos/mabna-mark.png" alt="" width="36" height="32" class="ink">
      <span class="brand__word">MABNA<small>Holding</small></span>
    </a>
    <nav class="hdr__nav" aria-label="Main">{nav}</nav>
    <div class="hdr__tools">
      <button class="iconbtn" type="button" data-theme-toggle aria-label="Toggle dark mode">{icon("contrast")}</button>
      <a class="btn btn--sm hdr__cta" href="{h}#contact">Contact {ARROW}</a>
      <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Open menu"><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="menu" id="menu" hidden>
  <div class="menu__in">
    <ol class="menu__big">{big}</ol>
    <div class="menu__side">
      <p class="mono menu__label">Group companies</p>
      <ul class="menu__cos">{cos}</ul>
      <p class="mono menu__label">Contact</p>
      <a href="mailto:{SITE["email"]}" class="menu__mail">{SITE["email"]}</a>
    </div>
  </div>
</div>
<main id="main">"""


def footer(base, products=True):
    comp = "".join(f'<li><a href="{base}companies/{c["slug"]}.html">{E(c["name"])}</a></li>' for c in COMPANIES)
    biz = "".join(f'<li><a href="{base}index.html#biz-{b["id"]}">{E(b["name"])}</a></li>' for b in BUSINESSES)
    pdata = {p["id"]: {
        "name": p["name"], "family": FAMILIES[p["family"]], "form": p["form"], "text": p["text"],
        "uses": p["uses"], "company": COMPANY[p["company"]]["name"],
        "href": f"{base}companies/{p['company']}.html", "img": f"{base}assets/img/products/{p['id']}.webp",
    } for p in PRODUCTS}
    drawer = f"""
<dialog class="drawer" id="drawer" aria-labelledby="dr-title">
  <div class="drawer__panel">
    <button class="drawer__close" type="button" data-close aria-label="Close">{icon("plus")}</button>
    <div class="drawer__img"><img alt="" data-dr="img"></div>
    <div class="drawer__body">
      <p class="mono eyebrow" data-dr="family"></p>
      <h3 id="dr-title" data-dr="name"></h3>
      <p class="drawer__text" data-dr="text"></p>
      <dl class="drawer__specs">
        <div><dt>Form</dt><dd data-dr="form"></dd></div>
        <div><dt>Supplied by</dt><dd><a data-dr="company" href="#"></a></dd></div>
        <div><dt>Specifications</dt><dd>Available on request, per contract</dd></div>
      </dl>
      <p class="mono eyebrow">Typical applications</p>
      <ul class="tags" data-dr="uses"></ul>
      <a class="btn" href="{base}index.html#contact" data-dr="quote" data-topic="Products">Request a quotation {ARROW}</a>
    </div>
  </div>
</dialog>
<script type="application/json" id="product-data">{json.dumps(pdata)}</script>""" if products else ""
    return f"""</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr__top">
      <p class="ftr__claim">Built on <em>solid ground.</em></p>
      <a class="btn btn--light" href="{base}index.html#contact">Start a conversation {ARROW}</a>
    </div>
    <div class="ftr__grid">
      <div>
        <p class="mono ftr__h">MABNA Holding</p>
        <p class="ftr__about"><span lang="fa" class="ftr__fa">مبنا</span> means <em>foundation</em> in Persian. Seven companies, five business areas, one integrated value chain.</p>
      </div>
      <div><p class="mono ftr__h">Businesses</p><ul>{biz}</ul></div>
      <div><p class="mono ftr__h">Group companies</p><ul>{comp}</ul></div>
      <div><p class="mono ftr__h">Contact</p><ul>
        <li><a href="mailto:{SITE["email"]}">{SITE["email"]}</a></li>
        <li><a href="{base}index.html#contact">Send a message</a></li>
        <li><a href="{base}index.html#projects">Project atlas</a></li>
      </ul>
      <div class="theme" role="group" aria-label="Colour theme">
        <button type="button" data-set-theme="light">Light</button><button type="button" data-set-theme="dark">Dark</button><button type="button" data-set-theme="auto">Auto</button>
      </div></div>
    </div>
  </div>
  <div class="ftr__word" aria-hidden="true">MABNA</div>
  <div class="wrap ftr__bottom">
    <span>&copy; <span data-year>2026</span> MABNA Holding. All rights reserved.</span>
    <span>Map data: Natural Earth</span>
    <a href="#main">Back to top &uarr;</a>
  </div>
</footer>{drawer}
<script src="{base}assets/js/main.js" defer></script>
</body>
</html>
"""


# ------------------------------------------------------------------ components
def map_svg(base, site_ids=None, interactive=True, crop=None, label="Map of Iran showing MABNA project sites"):
    W, H = MAP["width"], MAP["height"]
    vb = crop or (0, 0, W, H)
    hl = set(HIGHLIGHT_PROVINCES)
    provs = "".join(
        f'<path d="{p["d"]}" class="{"is-hl" if p["name"] in hl else ""}" data-prov="{E(p["name"])}"/>'
        for p in MAP["provinces"])
    plabels = "".join(
        f'<text x="{p["cx"]}" y="{p["cy"]}" class="map__plabel">{E(p["name"])}</text>'
        for p in MAP["provinces"] if p["name"] in hl)
    seas = [("Caspian Sea", 38.7, 51.2), ("Persian Gulf", 27.4, 51.0), ("Gulf of Oman", 25.0, 58.6)]
    countries = [("IRAQ", 33.0, 44.4), ("TURKMENISTAN", 39.2, 58.6), ("AFGHANISTAN", 33.6, 63.2),
                 ("PAKISTAN", 26.6, 63.2), ("SAUDI ARABIA", 26.2, 45.6)]
    labels = "".join(f'<text x="{proj(la, lo)[0]:.0f}" y="{proj(la, lo)[1]:.0f}" class="map__sea">{n}</text>' for n, la, lo in seas)
    labels += "".join(f'<text x="{proj(la, lo)[0]:.0f}" y="{proj(la, lo)[1]:.0f}" class="map__country">{n}</text>' for n, la, lo in countries)
    sites = []
    for sid, s in SITES.items():
        if site_ids is not None and sid not in site_ids:
            continue
        x, y = proj(s["lat"], s["lon"])
        projs = [p for p in PROJECTS if p["site"] == sid]
        areas = " ".join(sorted({p["area"] for p in projs}))
        n = len(projs)
        attrs = (f' tabindex="0" role="button" aria-label="{E(s["name"])}, {E(s["province"])}: {n} project{"s" if n > 1 else ""}"'
                 if interactive else "")
        sites.append(f"""<g class="site" data-site="{sid}" data-areas="{areas}" transform="translate({x:.1f} {y:.1f})"{attrs}>
  <g class="site__mk"><circle class="site__halo" r="22"/><circle class="site__ring" r="11"/><circle class="site__dot" r="{8 if n > 1 and interactive else 6}"/>
  {f'<text class="site__n" y="3.5">{n}</text>' if n > 1 and interactive else ''}
  <text class="site__label" x="16" y="-12">{E(s["name"])}</text></g>
</g>""")
    return f"""<svg class="map" viewBox="{' '.join(str(round(v)) for v in vb)}" role="img" aria-label="{E(label)}" preserveAspectRatio="xMidYMid meet">
<rect class="map__sea-bg" x="-200" y="-200" width="{W + 400}" height="{H + 400}"/>
<path class="map__nb" d="{MAP["neighbors"]}"/>
<g class="map__prov">{provs}</g>
<path class="map__iran" d="{MAP["iran"]}"/>
<g class="map__labels">{labels}{plabels}</g>
<g class="map__sites">{"".join(sites)}</g>
</svg>"""


def crop_for(site_ids, pad=300, ratio=4 / 3):
    pts = [proj(SITES[s]["lat"], SITES[s]["lon"]) for s in site_ids]
    x0, x1 = min(p[0] for p in pts) - pad, max(p[0] for p in pts) + pad
    y0, y1 = min(p[1] for p in pts) - pad, max(p[1] for p in pts) + pad
    w, h = x1 - x0, y1 - y0
    if w / h < ratio:
        d = h * ratio - w
        x0 -= d / 2
        w = h * ratio
    else:
        d = w / ratio - h
        y0 -= d / 2
        h = w / ratio
    return (x0, y0, w, h)


def product_card(p, i, base):
    return f"""<li class="pcard reveal" style="--d:{i % 4}" data-family="{p["family"]}">
  <button type="button" class="pcard__btn" data-product="{p["id"]}" aria-haspopup="dialog">
    <span class="pcard__top"><span>{i + 1:02d}</span><span>{E(FAMILIES[p["family"]])}</span></span>
    <span class="pcard__img"><img src="{base}assets/img/products/{p["id"]}.webp" alt="" loading="lazy" width="960" height="857"></span>
    <span class="pcard__foot">
      <span><span class="pcard__name">{E(p["name"])}</span><span class="pcard__co">{E(COMPANY[p["company"]]["name"])}</span></span>
      <span class="pcard__plus">{icon("plus")}</span>
    </span>
  </button>
</li>"""


def project_row(p, base):
    s = SITES[p["site"]]
    co = COMPANY.get(p["company"]) if p["company"] else None
    co_html = (f'<a class="prow__co" href="{base}companies/{co["slug"]}.html">{E(co["name"])} {icon("arrow-ur")}</a>'
               if co else '<span class="prow__co prow__co--muted">MABNA Holding</span>')
    return f"""<li class="prow" data-site="{p["site"]}" data-area="{p["area"]}">
  <div class="prow__img"><img src="{base}assets/img/{p["img"]}" alt="" loading="lazy"></div>
  <div class="prow__body">
    <p class="prow__meta"><span class="pill pill--{p["area"]}">{AREA_LABELS[p["area"]]}</span><span class="mono">{E(s["name"])}, {E(s["province"])}</span></p>
    <h3>{E(p["name"])}</h3>
    <p class="prow__text">{E(p["text"])}</p>
    {co_html}
  </div>
</li>"""


def company_areas(c):
    return " · ".join(BUSINESS[a]["name"] for a in c["areas"])


# ------------------------------------------------------------------ home
def build_home():
    base = ""
    reel = "".join(
        f'<figure class="reel__item{" is-active" if i == 2 else ""}" style="--i:{i}" data-reel-item>'
        f'<img src="assets/img/hero/{n}.webp" alt="" width="640" height="2214">'
        f'<figcaption><span class="mono">0{i + 1}</span>{E(l)}</figcaption></figure>'
        for i, (n, l) in enumerate(HERO_PANELS))
    stats = "".join(
        f'<li class="reveal" style="--d:{i}"><b><span data-count="{n}">{n}</span>{s}</b><span>{E(l)}</span></li>'
        for i, (n, s, l) in enumerate(STATS))
    marquee_items = "".join(f"<span>{E(b['name'])}</span><i>✦</i>" for b in BUSINESSES)

    stages = []
    for i, b in enumerate(BUSINESSES):
        cos = [c for c in COMPANIES if b["id"] in c["areas"]]
        co_links = "".join(f'<li><a href="companies/{c["slug"]}.html">{E(c["name"])} {icon("arrow-ur")}</a></li>' for c in cos)
        stages.append(f"""<article class="stage" id="biz-{b["id"]}" data-stage>
  <div class="stage__img"><img src="assets/img/{b["img"]}" alt="" loading="lazy"><span class="stage__num">0{i + 1}</span></div>
  <div class="stage__body">
    <p class="mono stage__verb">{E(b["verb"])}</p>
    <h3>{E(b["name"])}</h3>
    <p class="stage__title">{E(b["title"])}</p>
    <p class="stage__text">{E(b["text"])}</p>
    <p class="mono stage__label">Group companies</p>
    <ul class="stage__cos">{co_links}</ul>
  </div>
</article>""")
    steps = "".join(f'<li><span class="mono">0{i + 1}</span>{E(b["verb"])}</li>' for i, b in enumerate(BUSINESSES))

    index = "".join(f"""<li class="reveal" style="--d:{i % 3}"><a class="crow" href="companies/{c["slug"]}.html" data-preview="assets/img/{c["cover"]}">
  <span class="crow__num mono">0{i + 1}</span>
  <span class="crow__logo"><img src="assets/img/logos/{c["slug"]}.png" alt="" class="ink" loading="lazy"></span>
  <span class="crow__name">{E(c["name"])}</span>
  <span class="crow__meta"><span>{E(company_areas(c))}</span><span class="mono">{E(c["region"])}</span></span>
  <span class="crow__go">{icon("arrow-ur")}</span>
</a></li>""" for i, c in enumerate(COMPANIES))

    chips = "".join(f'<button type="button" class="chip" data-area="{k}"><i class="dot dot--{k}"></i>{E(v)}</button>'
                    for k, v in AREA_LABELS.items())
    rows = "".join(project_row(p, base) for p in PROJECTS)
    fam_tabs = "".join(f'<button type="button" class="tab" data-family="{k}">{E(v)}</button>' for k, v in FAMILIES.items())
    products = "".join(product_card(p, i, base) for i, p in enumerate(PRODUCTS))
    topics = ["General", "Products & quotations", "Investment", "Partnerships", "Careers", "Media"]
    topic_html = "".join(f'<label class="radio"><input type="radio" name="topic" value="{t}"{" checked" if i == 0 else ""}><span>{t}</span></label>'
                         for i, t in enumerate(topics))
    co_opts = "".join(f'<option>{E(c["name"])}</option>' for c in COMPANIES)
    site_meta = {k: {"name": v["name"], "province": v["province"], "coord": coord(v["lat"], v["lon"])} for k, v in SITES.items()}

    jsonld = {
        "@context": "https://schema.org", "@type": "Organization", "name": "MABNA Holding",
        "url": SITE["url"], "logo": SITE["url"] + "/assets/img/logos/mabna-mark.png", "email": SITE["email"],
        "subOrganization": [{"@type": "Organization", "name": c["name"],
                             "url": f'{SITE["url"]}/companies/{c["slug"]}.html'} for c in COMPANIES],
    }

    body = f"""
<section class="hero night" id="top">
  <canvas class="topo" data-topo aria-hidden="true"></canvas>
  <div class="hero__glow" aria-hidden="true"></div>
  <div class="wrap hero__in">
    <div class="hero__copy">
      <p class="mono eyebrow hero__eyebrow intro" style="--i:0"><span class="dot dot--live"></span>Industrial holding · Iran</p>
      <h1 class="display">{lines(["Foundations", "for tomorrow's", "<em>industry.</em>"])}</h1>
      <p class="hero__lead intro" style="--i:4">Seven companies across mining, metals, manufacturing, clean energy and advanced materials. One integrated chain, from the ground to the market.</p>
      <div class="hero__cta intro" style="--i:5">
        <a class="btn btn--light" href="#businesses">Explore the group {ARROW}</a>
        <a class="link link--light" href="#projects">Project atlas</a>
      </div>
    </div>
    <div class="reel intro" style="--i:3" data-reel>{reel}</div>
  </div>
  <div class="wrap hero__foot intro" style="--i:6">
    <span class="mono">32.65°N 51.67°E</span>
    <a href="#about" class="scrollcue"><span></span>Scroll</a>
    <span class="mono">Mining · Metals · Energy · Materials</span>
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="marquee__track">{marquee_items * 2}</div><div class="marquee__track">{marquee_items * 2}</div></div>

<section class="section manifesto" id="about">
  <div class="wrap manifesto__in">
    <aside class="manifesto__def reveal">
      <p class="manifesto__fa" lang="fa">مبنا</p>
      <p class="mono">mabnā · noun · Persian</p>
      <p class="manifesto__mean">Foundation; basis; the ground on which something is built.</p>
    </aside>
    <div>
      <p class="mono eyebrow reveal">About the group</p>
      <p class="manifesto__text" data-words>{words("We believe lasting industry is built from the ground up. That is why MABNA brings every link of the chain under one roof: exploring and extracting resources, transforming them in our plants, powering production with clean energy, investing in new knowledge and delivering to markets.")}</p>
      <ul class="stats">{stats}</ul>
    </div>
  </div>
</section>

<section class="chain night" id="businesses" data-hscroll>
  <div class="chain__sticky">
    <div class="wrap chain__head">
      <div>
        <p class="mono eyebrow">Five business areas</p>
        <h2>From the ground <em>to the market.</em></h2>
      </div>
      <ol class="chain__steps" data-steps>{steps}</ol>
    </div>
    <div class="chain__viewport"><div class="chain__track" data-track>{"".join(stages)}</div></div>
    <div class="wrap"><div class="chain__bar"><span data-bar></span></div></div>
  </div>
</section>

<section class="section companies" id="companies">
  <div class="wrap">
    <div class="sechead">
      <div><p class="mono eyebrow reveal">The MABNA group</p><h2 class="reveal">Seven companies.<br><em>One foundation.</em></h2></div>
      <p class="sechead__aside reveal">Each company has its own expertise and its own customers. Together they share resources, know-how and a long-term view.</p>
    </div>
    <ol class="cindex">{index}</ol>
  </div>
  <div class="cpreview" aria-hidden="true" data-cpreview><img alt=""></div>
</section>

<section class="bleed" aria-label="Renewable energy">
  <div class="bleed__img" data-parallax-img><img src="assets/img/business/energy-wide.webp" alt="Solar power plant in a desert valley" loading="lazy"></div>
  <div class="wrap bleed__in">
    <p class="mono eyebrow eyebrow--light reveal">Renewable energy · Tiran, Isfahan</p>
    <h2 class="reveal">Steel and sunlight,<br><em>side by side.</em></h2>
    <p class="reveal">In Tiran, the group is building a steelmaking factory and a solar power plant on the same territory, so that part of the energy heavy industry needs is produced cleanly, on site.</p>
    <a class="btn btn--light reveal" href="companies/talayeh-afrooz-tirana.html">Discover T.A.T.CO {ARROW}</a>
  </div>
</section>

<section class="section atlas night" id="projects">
  <div class="wrap">
    <div class="sechead">
      <div><p class="mono eyebrow reveal">Project atlas</p><h2 class="reveal">Where we <em>build.</em></h2></div>
      <div class="atlas__kpi reveal"><b>{len(PROJECTS)}</b><span class="mono">industrial projects<br>{len(SITES)} sites · {len(HIGHLIGHT_PROVINCES)} provinces</span></div>
    </div>
    <div class="atlas__filters reveal" role="group" aria-label="Filter by business area">
      <button type="button" class="chip is-active" data-area="all">All</button>{chips}
    </div>
    <div class="atlas__grid">
      <div class="atlas__map reveal" data-atlas>
        {map_svg(base)}
        <div class="maptip" data-maptip hidden></div>
        <p class="atlas__note mono">Markers show a city or area, not an exact site boundary.</p>
      </div>
      <div class="atlas__panel">
        <div class="atlas__ph">
          <div><p class="mono eyebrow" data-panel-kicker>All sites</p><h3 data-panel-title>All projects</h3><p class="mono atlas__coord" data-panel-coord>{len(PROJECTS)} projects across Iran</p></div>
          <button type="button" class="btn btn--sm btn--ghost" data-reset hidden>Show all</button>
        </div>
        <ul class="prows" data-prows>{rows}</ul>
        <p class="atlas__empty" data-empty hidden>No project matches this selection.</p>
      </div>
    </div>
  </div>
  <script type="application/json" id="site-data">{json.dumps(site_meta, ensure_ascii=False)}</script>
</section>

<section class="section split" aria-label="Investment and development">
  <div class="wrap split__in">
    <div class="split__media reveal"><div class="split__img" data-parallax-img><img src="assets/img/business/industrial-wide.webp" alt="Precision machining of a metal component" loading="lazy"></div></div>
    <div class="split__copy">
      <p class="mono eyebrow reveal">Investment &amp; development</p>
      <h2 class="reveal">Room for ideas <em>to grow.</em></h2>
      <p class="reveal">Knowledge-based companies sit alongside MABNA's activities in trade, production, mining and energy. That gives new technologies something rare: real raw materials, real plants and real customers to prove themselves.</p>
      <ul class="ticks">
        <li class="reveal">{icon("factory")}<span><b>Pilot lines</b> in Tiran to validate new metallurgical processes.</span></li>
        <li class="reveal">{icon("atom")}<span><b>Nanomaterials</b> developed and produced for industrial use.</span></li>
        <li class="reveal">{icon("arrow")}<span><b>A route to scale</b> through the group's plants and markets.</span></li>
      </ul>
      <a class="link reveal" href="companies/ferro-poulad-alborz.html">Ferro Poulad Alborz {ARROW}</a>
      <a class="link reveal" href="companies/arna-nano-faravar.html">Arna Nano Faravar {ARROW}</a>
    </div>
  </div>
</section>

<section class="section products" id="products">
  <div class="wrap">
    <div class="sechead">
      <div><p class="mono eyebrow reveal">Portfolio</p><h2 class="reveal">Materials that <em>move industry.</em></h2></div>
      <p class="sechead__aside reveal">A selection from more than fifty products supplied by the group. Select a product for details or a quotation.</p>
    </div>
    <div class="tabs reveal" role="group" aria-label="Filter products"><button type="button" class="tab is-active" data-family="all">All</button>{fam_tabs}</div>
    <ul class="pgrid" data-pgrid>{products}</ul>
  </div>
</section>

<section class="section resp night" id="responsibility">
  <div class="wrap">
    <div class="resp__head">
      <p class="mono eyebrow reveal">Responsibility</p>
      <h2 class="reveal">Growing with the regions <em>where we work.</em></h2>
    </div>
    <div class="resp__grid">
      <div class="resp__big reveal"><b data-count="12">12</b><span>community initiatives in the provinces where the group operates.</span></div>
      <ul class="resp__list">
        <li class="reveal">{icon("cap")}<div><h3>Education</h3><p>Supporting schools, training and skills development close to our sites.</p></div></li>
        <li class="reveal" style="--d:1">{icon("leaf")}<div><h3>Environment</h3><p>Clean energy at industrial sites, responsible water use and land rehabilitation.</p></div></li>
        <li class="reveal" style="--d:2">{icon("people")}<div><h3>Local prosperity</h3><p>Local hiring and regional suppliers, so that value stays where it is created.</p></div></li>
      </ul>
    </div>
  </div>
</section>

<section class="section contact" id="contact">
  <div class="wrap contact__in">
    <div class="contact__copy">
      <p class="mono eyebrow reveal">Contact</p>
      <h2 class="reveal">Let's build on <em>solid ground.</em></h2>
      <p class="reveal">Buyer, supplier, investor or future colleague: tell us about your project and the right team within the group will get back to you.</p>
      <ul class="contact__list reveal">
        <li>{icon("mail")}<a href="mailto:{SITE["email"]}">{SITE["email"]}</a></li>
        <li>{icon("globe")}<a href="{SITE["url"]}">{SITE["domain"]}</a></li>
      </ul>
    </div>
    <form class="form reveal" data-contact data-email="{SITE["email"]}" novalidate>
      <fieldset class="form__topics"><legend class="mono">I'm writing about</legend>{topic_html}</fieldset>
      <div class="form__row">
        <label class="field"><input name="name" required autocomplete="name" placeholder=" "><span>Full name</span></label>
        <label class="field"><input name="email" type="email" required autocomplete="email" placeholder=" "><span>Email</span></label>
      </div>
      <div class="form__row">
        <label class="field"><input name="org" autocomplete="organization" placeholder=" "><span>Organisation</span></label>
        <label class="field field--select"><select name="company"><option value="">MABNA Holding</option>{co_opts}</select><span>Addressed to</span></label>
      </div>
      <label class="field"><textarea name="message" rows="4" required placeholder=" "></textarea><span>Your message</span></label>
      <div class="form__foot">
        <button class="btn" type="submit">Send message {ARROW}</button>
        <p class="form__note" data-form-note aria-live="polite"></p>
      </div>
    </form>
  </div>
</section>
"""
    title = "MABNA Holding | Foundations for tomorrow's industry"
    desc = ("MABNA Holding brings together seven companies across mining, metals trading, industrial "
            "production, renewable energy and knowledge-based investment in Iran.")
    extra = f'<script type="application/ld+json">{json.dumps(jsonld)}</script>\n'
    return head(title, desc, base, "", extra) + header(base, True) + body + footer(base)


# ------------------------------------------------------------------ company
def build_company(i, c):
    base = "../"
    nxt = COMPANIES[(i + 1) % len(COMPANIES)]
    prv = COMPANIES[i - 1]
    projs = [p for p in PROJECTS if p["company"] == c["slug"]]
    prods = [(k, p) for k, p in enumerate(PRODUCTS) if p["company"] == c["slug"]]
    site_ids = sorted({p["site"] for p in projs})
    short = f'<span class="chip-logo__short mono">{E(c["short"])}</span>' if c.get("short") else ""
    about = "".join(f'<p class="reveal" style="--d:{k}">{E(t)}</p>' for k, t in enumerate(c["about"]))
    caps = "".join(f"""<li class="cap reveal" style="--d:{k}">
  <span class="cap__ico">{icon(ic)}</span><span class="mono cap__n">0{k + 1}</span>
  <h3>{E(t)}</h3><p>{E(d)}</p>
</li>""" for k, (ic, t, d) in enumerate(c["activities"]))
    gallery = "".join(f"""<figure class="gal__item reveal" style="--d:{k}" data-speed="{[0.06, -0.04, 0.09][k]}">
  <img src="../assets/img/hero/{n}.webp" alt="" loading="lazy"><figcaption class="mono">{E(PANEL_LABEL[n])}</figcaption></figure>""" for k, n in enumerate(c["panels"]))
    chain = "".join(f"""<li class="{"is-on" if b["id"] in c["areas"] else ""}"><span class="mono">0{k + 1}</span><b>{E(b["verb"])}</b><span>{E(b["name"])}</span></li>"""
                    for k, b in enumerate(BUSINESSES))

    sub = [("Overview", "#overview"), ("Capabilities", "#capabilities"), ("Value chain", "#chain")]
    if projs:
        sub.append(("Projects", "#co-projects"))
    if prods:
        sub.append(("Products", "#co-products"))
    sub.append(("Contact", "#co-contact"))
    subnav = "".join(f'<a href="{a}">{n}</a>' for n, a in sub)

    proj_html = ""
    if projs:
        cards = "".join(project_row(p, base) for p in projs)
        sites_txt = " · ".join(f'{SITES[s]["name"]} — {coord(SITES[s]["lat"], SITES[s]["lon"])}' for s in site_ids)
        proj_html = f"""<section class="section night coproj" id="co-projects">
  <div class="wrap">
    <div class="sechead"><div><p class="mono eyebrow reveal">On the ground</p><h2 class="reveal">Projects</h2></div>
    <a class="link link--light reveal" href="../index.html#projects">Full project atlas {ARROW}</a></div>
    <div class="coproj__grid">
      <div class="coproj__map reveal">{map_svg(base, site_ids, False, crop_for(site_ids), "Location of " + c["name"] + " projects")}<p class="mono atlas__note">{E(sites_txt)}</p></div>
      <ul class="prows prows--static">{cards}</ul>
    </div>
  </div>
</section>"""

    prod_html = ""
    if prods:
        prod_html = f"""<section class="section products" id="co-products">
  <div class="wrap">
    <div class="sechead"><div><p class="mono eyebrow reveal">Portfolio</p><h2 class="reveal">Products</h2></div>
    <a class="link reveal" href="../index.html#products">All group products {ARROW}</a></div>
    <ul class="pgrid pgrid--few">{"".join(product_card(p, k, base) for k, p in prods)}</ul>
  </div>
</section>"""

    facts = [("Business area", company_areas(c)), ("Region", c["region"]),
             ("Projects", str(len(projs)) if projs else "Group-wide"),
             ("Products", str(len(prods)) if prods else "—")]
    facts_html = "".join(f'<div><dt class="mono">{E(k)}</dt><dd>{E(v)}</dd></div>' for k, v in facts)

    body = f"""
<section class="chero night">
  <canvas class="topo" data-topo data-soft aria-hidden="true"></canvas>
  <div class="chero__media"><img src="../assets/img/{c["cover"]}" alt="" class="chero__img"></div>
  <div class="wrap chero__in">
    <nav class="crumbs mono intro" style="--i:0" aria-label="Breadcrumb"><a href="../index.html">Home</a><span>/</span><a href="../index.html#companies">Companies</a><span>/</span><span aria-current="page">{E(c["name"])}</span></nav>
    <div class="chip-logo intro" style="--i:1"><img src="../assets/img/logos/{c["slug"]}.png" alt="{E(c["name"])} logo" class="ink ink--inv">{short}</div>
    <p class="mono eyebrow eyebrow--light intro" style="--i:1">{E(company_areas(c))}</p>
    <h1 class="display display--co">{lines(c["name"].split(" ", 1) if len(c["name"]) > 16 else [c["name"]])}</h1>
    <p class="chero__tag intro" style="--i:4">{E(c["tagline"])}</p>
    <dl class="chero__facts intro" style="--i:5">{facts_html}</dl>
  </div>
</section>

<nav class="subnav" aria-label="On this page" data-subnav>
  <div class="wrap subnav__in"><span class="subnav__name">{E(c["name"])}</span><div class="subnav__links">{subnav}</div>
  <a class="subnav__next mono" href="{nxt["slug"]}.html">Next: {E(nxt["name"])} {ARROW}</a></div>
</nav>

<section class="section overview" id="overview">
  <div class="wrap overview__in">
    <p class="mono eyebrow reveal">Overview</p>
    <p class="overview__lead" data-words>{words(c["lead"])}</p>
    <div class="overview__cols">
      <p class="overview__intro reveal">{E(c["intro"])}</p>
      <div class="overview__about">{about}</div>
    </div>
  </div>
</section>

<section class="section caps" id="capabilities">
  <div class="wrap">
    <div class="sechead"><div><p class="mono eyebrow reveal">Capabilities</p><h2 class="reveal">What we <em>do.</em></h2></div></div>
    <ol class="caps__grid">{caps}</ol>
  </div>
</section>

<section class="gal" aria-label="Gallery">
  <div class="wrap gal__in">{gallery}</div>
  <div class="wrap"><blockquote class="gal__quote reveal"><p>&ldquo;{E(c["quote"])}&rdquo;</p><footer class="mono">{E(c["name"])}</footer></blockquote></div>
</section>

<section class="section cchain" id="chain">
  <div class="wrap">
    <div class="sechead"><div><p class="mono eyebrow reveal">Position in the group</p><h2 class="reveal">Our place in <em>the value chain.</em></h2></div>
    <p class="sechead__aside reveal">MABNA's five business areas form one chain, from the ground to the market. Highlighted: where {E(c["name"])} contributes.</p></div>
    <ol class="cchain__line reveal">{chain}</ol>
  </div>
</section>

{proj_html}
{prod_html}

<section class="cocta night" id="co-contact">
  <div class="wrap cocta__in">
    <p class="mono eyebrow eyebrow--light reveal">Work with us</p>
    <h2 class="reveal">Talk to <em>{E(c["name"])}.</em></h2>
    <p class="reveal">Your message reaches the company directly through MABNA Holding.</p>
    <a class="btn btn--light reveal" href="../index.html#contact" data-topic="General" data-company="{E(c["name"])}">Get in touch {ARROW}</a>
  </div>
</section>

<nav class="nextco" aria-label="More group companies">
  <a class="nextco__prev" href="{prv["slug"]}.html"><span class="mono">&larr; Previous</span>{E(prv["name"])}</a>
  <a class="nextco__next" href="{nxt["slug"]}.html">
    <img src="../assets/img/{nxt["cover"]}" alt="" loading="lazy">
    <span class="mono">Next company &rarr;</span><span class="nextco__name">{E(nxt["name"])}</span>
  </a>
</nav>
"""
    title = f"{c['name']} | MABNA Holding"
    return head(title, c["intro"], base, f"companies/{c['slug']}.html") + header(base, False) + body + footer(base, bool(prods))


def build_404():
    base = "/"
    body = f"""
<section class="nf night">
  <canvas class="topo" data-topo aria-hidden="true"></canvas>
  <div class="wrap nf__in">
    <p class="mono eyebrow eyebrow--light">Error 404</p>
    <h1 class="display">{lines(["Off the", "<em>map.</em>"])}</h1>
    <p class="hero__lead intro" style="--i:3">The page you are looking for does not exist or has moved.</p>
    <a class="btn btn--light intro" style="--i:4" href="/index.html">Back to home {ARROW}</a>
  </div>
</section>"""
    return head("Page not found | MABNA Holding", "Page not found.", base, "404.html") + header(base, False) + body + footer(base, False)


def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", path)


if __name__ == "__main__":
    write("index.html", build_home())
    for i, c in enumerate(COMPANIES):
        write(f"companies/{c['slug']}.html", build_company(i, c))
    write("404.html", build_404())
    urls = [""] + [f"companies/{c['slug']}.html" for c in COMPANIES]
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + "".join(f"  <url><loc>{SITE['url']}/{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {SITE['url']}/sitemap.xml\n")
