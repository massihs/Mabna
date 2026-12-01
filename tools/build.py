"""Generate index.html and companies/*.html from tools/content.py.

Usage: python3 tools/build.py
"""
import html
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from content import (SITE, STATS, HERO_PANELS, BUSINESSES, PRODUCTS, PROJECTS,  # noqa: E402
                     PROVINCES, AREA_LABELS, COMPANIES)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
E = html.escape
COMPANY = {c["slug"]: c for c in COMPANIES}
BUSINESS = {b["id"]: b for b in BUSINESSES}

ARROW = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
PLUS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'


def head(title, desc, base):
    return f"""<!doctype html>
<html lang="en" data-theme="auto">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta name="theme-color" content="#1b1e23">
<link rel="icon" href="{base}assets/img/logos/mabna-mark.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{base}assets/css/style.css">
<script>document.documentElement.classList.add('js');try{{var t=localStorage.getItem('mabna-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>"""


def header(base, home):
    h = "" if home else f"{base}index.html"
    links = [("About", "#about"), ("Businesses", "#businesses"), ("Companies", "#companies"),
             ("Projects", "#projects"), ("Products", "#products"), ("Contact", "#contact")]
    nav = "".join(f'<a href="{h}{a}">{n}</a>' for n, a in links)
    return f"""
<div class="topbar">
  <div class="wrap topbar__in">
    <span class="topbar__tag">{E(SITE["tagline"])}</span>
    <div class="theme" role="group" aria-label="Colour theme">
      <button type="button" data-set-theme="light" aria-label="Day theme"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span>Day</span></button>
      <button type="button" data-set-theme="dark" aria-label="Night theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><span>Night</span></button>
      <button type="button" data-set-theme="auto" aria-label="Follow system"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Auto</span></button>
    </div>
  </div>
</div>
<header class="header" data-header>
  <div class="wrap header__in">
    <a class="brand" href="{base}index.html" aria-label="MABNA Holding, home">
      <img src="{base}assets/img/logos/mabna-mark.png" alt="" width="38" height="33" class="ink">
      <span class="brand__word"><b>MABNA</b><small>Holding</small></span>
    </a>
    <nav class="nav" id="nav" aria-label="Main">{nav}</nav>
    <a class="btn btn--line header__cta" href="{h}#contact">Get in touch</a>
    <button class="burger" type="button" aria-controls="nav" aria-expanded="false" aria-label="Open menu"><span></span><span></span></button>
  </div>
</header>
<main id="main">"""


def footer(base):
    comp = "".join(f'<li><a href="{base}companies/{c["slug"]}.html">{E(c["name"])}</a></li>' for c in COMPANIES)
    biz = "".join(f'<li><a href="{base}index.html#biz-{b["id"]}">{E(b["name"])}</a></li>' for b in BUSINESSES)
    return f"""</main>
<footer class="footer">
  <div class="wrap footer__grid">
    <div class="footer__brand">
      <a class="brand brand--light" href="{base}index.html">
        <img src="{base}assets/img/logos/mabna-mark.png" alt="" width="38" height="33" class="ink ink--inv">
        <span class="brand__word"><b>MABNA</b><small>Holding</small></span>
      </a>
      <p>Connecting trade, industry and investment across five business areas and seven group companies.</p>
    </div>
    <div><h4>Businesses</h4><ul>{biz}</ul></div>
    <div><h4>Group companies</h4><ul>{comp}</ul></div>
    <div><h4>Contact</h4><ul>
      <li><a href="mailto:{SITE["email"]}">{SITE["email"]}</a></li>
      <li><a href="{base}index.html#contact">Send a message</a></li>
      <li><a href="{base}index.html#projects">Project atlas</a></li>
    </ul></div>
  </div>
  <div class="wrap footer__bottom">
    <span>&copy; <span data-year>2026</span> MABNA Holding. All rights reserved.</span>
    <a href="#main" class="totop">Back to top &uarr;</a>
  </div>
</footer>
<dialog class="modal" id="product-modal" aria-labelledby="pm-title">
  <button class="modal__close" type="button" data-close aria-label="Close">&times;</button>
  <div class="modal__grid">
    <div class="modal__img"><img alt="" data-pm-img></div>
    <div class="modal__body">
      <p class="eyebrow" data-pm-company></p>
      <h3 id="pm-title" data-pm-title></h3>
      <p data-pm-text></p>
      <h4>Typical applications</h4>
      <ul class="tags" data-pm-uses></ul>
      <a class="btn" data-pm-quote href="{base}index.html#contact">Request a quote {ARROW}</a>
    </div>
  </div>
</dialog>
<script src="{base}assets/js/main.js" defer></script>
</body>
</html>
"""


def product_card(p, i, base):
    c = COMPANY[p["company"]]
    uses = "|".join(p["uses"])
    return f"""<li class="product reveal" style="--d:{i % 5}">
  <button type="button" class="product__btn" data-product
    data-name="{E(p["name"])}" data-company="{E(c["name"])}" data-text="{E(p["text"])}"
    data-uses="{E(uses)}" data-img="{base}assets/img/products/{p["id"]}.jpg">
    <span class="product__num">{i + 1:02d}</span>
    <span class="product__img"><img src="{base}assets/img/products/{p["id"]}.jpg" alt="{E(p["name"])}" loading="lazy" width="460" height="410"></span>
    <span class="product__name">{E(p["name"])}</span>
    <span class="product__co">{E(c["name"])}</span>
    <span class="product__more">View product {PLUS}</span>
  </button>
</li>"""


def project_card(p, base, i=0):
    co = COMPANY.get(p["company"]) if p["company"] else None
    co_html = (f'<a class="project__co" href="{base}companies/{co["slug"]}.html">{E(co["name"])} {ARROW}</a>'
               if co else '<span class="project__co project__co--muted">MABNA Holding</span>')
    return f"""<li class="project reveal" style="--d:{i % 4}" data-area="{p["area"]}" data-province="{p["province"]}">
  <div class="project__img"><img src="{base}assets/img/{p["img"]}" alt="" loading="lazy"></div>
  <div class="project__body">
    <span class="pill pill--{p["area"]}">{AREA_LABELS[p["area"]]}</span>
    <h3>{E(p["name"])}</h3>
    <p class="project__place"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>{E(p["place"])}</p>
    <p class="project__text">{E(p["text"])}</p>
    {co_html}
  </div>
</li>"""


def panels(names, base, cls="panels"):
    out = []
    for i, n in enumerate(names):
        label = dict(HERO_PANELS).get(n, "")
        out.append(f'<figure class="panel" style="--i:{i}"><img src="{base}assets/img/hero/{n}.jpg" alt="{E(label)}" width="190" height="655"><figcaption>{E(label)}</figcaption></figure>')
    return f'<div class="{cls}" data-parallax>' + "".join(out) + "</div>"


def company_tile(c, base, cls="co-tile"):
    areas = " · ".join(BUSINESS[a]["name"] for a in c["areas"])
    return f"""<li><a class="{cls} reveal" href="{base}companies/{c["slug"]}.html">
  <span class="co-tile__logo"><img src="{base}assets/img/logos/{c["slug"]}.png" alt="" class="ink" loading="lazy"></span>
  <span class="co-tile__name">{E(c["name"])}</span>
  <span class="co-tile__area">{E(areas)}</span>
  <span class="co-tile__go">Company profile {ARROW}</span>
</a></li>"""


# ---------------------------------------------------------------- home page

def build_home():
    base = ""
    stats = "".join(f'<li class="stat reveal" style="--d:{i}"><b data-count="{n}">{n}</b><span>{E(l)}</span></li>'
                    for i, (n, l) in enumerate(STATS))

    biz_cards = []
    for i, b in enumerate(BUSINESSES):
        cos = [c for c in COMPANIES if b["id"] in c["areas"]]
        co_links = "".join(f'<a href="companies/{c["slug"]}.html">{E(c["name"])}</a>' for c in cos)
        biz_cards.append(f"""<li class="biz reveal" id="biz-{b["id"]}" style="--d:{i}">
  <div class="biz__img"><img src="assets/img/{b["img"]}" alt="" loading="lazy"><span class="biz__num">{i + 1:02d}</span></div>
  <h3>{E(b["name"])}</h3>
  <p>{E(b["text"])}</p>
  <div class="biz__cos">{co_links}</div>
</li>""")

    companies = "".join(company_tile(c, base) for c in COMPANIES)
    products = "".join(product_card(p, i, base) for i, p in enumerate(PRODUCTS))
    projects = "".join(project_card(p, base, i) for i, p in enumerate(PROJECTS))

    counts = {k: sum(1 for p in PROJECTS if p["province"] == k) for k in PROVINCES}
    hotspots = "".join(
        f'<button type="button" class="hotspot" style="left:{x}%;top:{y}%" data-province="{k}" '
        f'aria-label="{E(n)}: {counts[k]} projects"><span>{E(n)}</span></button>'
        for k, (n, x, y) in PROVINCES.items())
    prov_opts = "".join(f'<option value="{k}">{E(n)}</option>' for k, (n, _, _) in PROVINCES.items())
    area_btns = "".join(f'<button type="button" class="chip" data-filter-area="{k}"><i class="dot dot--{k}"></i>{E(v)}</button>'
                        for k, v in AREA_LABELS.items())
    contact_opts = "".join(f'<option>{E(c["name"])}</option>' for c in COMPANIES)

    body = f"""
<section class="hero" id="top">
  <div class="wrap hero__in">
    <div class="hero__copy">
      <p class="eyebrow eyebrow--light reveal">MABNA Holding</p>
      <h1 class="reveal" style="--d:1">From today's potential.<br><em>To tomorrow's possibilities.</em></h1>
      <p class="hero__lead reveal" style="--d:2">Connecting trade, industry and investment across five business areas and seven group companies, from the mine to the market.</p>
      <div class="hero__cta reveal" style="--d:3">
        <a class="btn btn--light" href="#businesses">Explore our businesses {ARROW}</a>
        <a class="link link--light" href="#companies">Meet the group</a>
      </div>
    </div>
    {panels([n for n, _ in HERO_PANELS], base, "panels panels--hero")}
  </div>
  <div class="wrap hero__foot"><span>Industry &amp; production</span><span>Scroll to discover</span></div>
</section>

<section class="stats" aria-label="Key figures">
  <ul class="wrap stats__in">{stats}</ul>
</section>

<section class="section intro" id="about">
  <div class="wrap intro__in">
    <p class="eyebrow reveal">The group</p>
    <h2 class="reveal">Diverse businesses.<br>A common foundation.</h2>
    <div class="intro__cols">
      <p class="lead reveal">MABNA Holding brings together mineral and metal trading, investment in knowledge-based companies, industrial production, renewable energy, and mineral exploration, extraction and mine operations.</p>
      <p class="reveal" style="--d:1">Each company has its own expertise and its own customers. Together they form an integrated value chain: raw materials secured upstream, transformed by industry, powered increasingly by clean energy, and delivered to markets through the group's trading network.</p>
    </div>
    <ol class="chain reveal" aria-label="Integrated value chain">
      <li><b>01</b>Explore &amp; extract</li><li><b>02</b>Process &amp; produce</li><li><b>03</b>Innovate</li><li><b>04</b>Power</li><li><b>05</b>Trade &amp; deliver</li>
    </ol>
  </div>
</section>

<section class="section section--tint" id="businesses">
  <div class="wrap">
    <div class="sec-head">
      <div><p class="eyebrow reveal">Business areas</p><h2 class="reveal">Explore our businesses</h2></div>
      <p class="sec-head__aside reveal">Five areas. One horizon.</p>
    </div>
    <ul class="biz-grid">{"".join(biz_cards)}</ul>
  </div>
</section>

<section class="feature">
  <div class="feature__img reveal"><img src="assets/img/business/energy-wide.jpg" alt="Solar power plant in a desert landscape" loading="lazy"></div>
  <div class="feature__copy">
    <p class="eyebrow reveal">Renewable energy</p>
    <h2 class="reveal">A new energy perspective</h2>
    <p class="reveal">Renewable energy is one of MABNA Holding's five business areas. By building solar capacity next to its industrial sites, the group connects heavy industry with new opportunities for cleaner development.</p>
    <a class="btn btn--line reveal" href="companies/talayeh-afrooz-tirana.html">Discover the Tiran projects {ARROW}</a>
  </div>
</section>

<section class="section" id="companies">
  <div class="wrap">
    <div class="sec-head sec-head--center">
      <p class="eyebrow reveal">The MABNA group</p>
      <h2 class="reveal">Our group companies</h2>
      <p class="sec-head__sub reveal">Seven companies, each with its own expertise. Select a company to read its profile.</p>
    </div>
    <ul class="co-grid">{companies}</ul>
  </div>
</section>

<section class="feature feature--rev">
  <div class="feature__img reveal"><img src="assets/img/business/industrial-wide.jpg" alt="Precision machining of a metal part" loading="lazy"></div>
  <div class="feature__copy">
    <p class="eyebrow reveal">Investment &amp; development</p>
    <h2 class="reveal">Room for ideas to grow</h2>
    <p class="reveal">Investment in and development of knowledge-based companies sit alongside MABNA's activities in trade, production, mining and energy, giving new technologies a direct route to industrial scale.</p>
    <a class="btn btn--line reveal" href="companies/ferro-poulad-alborz.html">Explore development {ARROW}</a>
  </div>
</section>

<section class="section" id="projects">
  <div class="wrap">
    <div class="sec-head">
      <div>
        <p class="eyebrow reveal">Development &amp; responsibility</p>
        <h2 class="reveal">Projects</h2>
        <p class="sec-head__sub reveal">From energy and industry to mining and innovation. Select a region on the map or filter the list to explore MABNA's projects.</p>
      </div>
      <p class="bignum reveal"><b>{len(PROJECTS)}</b><span>industrial projects<br>across {len(PROVINCES)} provinces</span></p>
    </div>
    <div class="filters reveal">
      <div class="chips" role="group" aria-label="Filter by business area">
        <button type="button" class="chip is-active" data-filter-area="all">All projects</button>{area_btns}
      </div>
      <label class="select"><span>Province</span>
        <select data-filter-province><option value="all">All provinces</option>{prov_opts}</select>
      </label>
    </div>
    <div class="atlas">
      <aside class="atlas__map reveal">
        <div class="atlas__head"><span class="eyebrow">Iran / Project atlas</span><button type="button" class="btn btn--sm btn--line" data-reset>Full view</button></div>
        <div class="map"><img src="assets/img/projects/iran-atlas.jpg" alt="Map of Iran showing MABNA project regions" loading="lazy">{hotspots}</div>
        <ul class="legend"><li><i class="dot dot--red"></i>Industrial project</li><li><i class="dot dot--green"></i>Community project</li></ul>
        <p class="atlas__note">Markers indicate a city or region, not an exact project site.<br>Map data: geoBoundaries &middot; &copy; OpenStreetMap contributors &middot; ODbL</p>
      </aside>
      <div class="atlas__list">
        <p class="atlas__count" aria-live="polite"><b data-project-count>{len(PROJECTS)}</b> projects in this selection</p>
        <ul class="projects">{projects}</ul>
        <p class="empty" data-empty hidden>No project matches this selection.</p>
      </div>
    </div>
  </div>
</section>

<section class="section section--dark responsibility">
  <div class="wrap resp__in">
    <div>
      <p class="eyebrow eyebrow--light reveal">Community</p>
      <h2 class="reveal">Growing with the regions where we work</h2>
      <p class="reveal">Alongside its industrial projects, MABNA supports community initiatives in the provinces where it operates, with a focus on education, the environment and local employment.</p>
    </div>
    <ul class="pillars">
      <li class="reveal"><b>Education</b><span>Supporting schools, training and skills development close to our sites.</span></li>
      <li class="reveal" style="--d:1"><b>Environment</b><span>Clean energy, responsible water use and site rehabilitation.</span></li>
      <li class="reveal" style="--d:2"><b>Local employment</b><span>Prioritising local hiring and regional suppliers.</span></li>
    </ul>
  </div>
</section>

<section class="section" id="products">
  <div class="wrap">
    <div class="sec-head">
      <div><p class="eyebrow reveal">Portfolio</p><h2 class="reveal">Products</h2></div>
      <p class="sec-head__aside reveal">A selection from 50+ products across the group.</p>
    </div>
    <ul class="products">{products}</ul>
  </div>
</section>

<section class="section section--tint" id="contact">
  <div class="wrap contact">
    <div>
      <p class="eyebrow reveal">Contact</p>
      <h2 class="reveal">Let's build what comes next</h2>
      <p class="reveal">Whether you are a buyer, a supplier, an investor or a future colleague, tell us about your project and the right team within the group will get back to you.</p>
      <ul class="contact__list reveal">
        <li><span>Email</span><a href="mailto:{SITE["email"]}">{SITE["email"]}</a></li>
        <li><span>Web</span><a href="https://{SITE["domain"]}">{SITE["domain"]}</a></li>
      </ul>
    </div>
    <form class="form reveal" data-contact data-email="{SITE["email"]}">
      <div class="form__row">
        <label>Name<input name="name" required autocomplete="name"></label>
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
      </div>
      <div class="form__row">
        <label>Company<input name="company" autocomplete="organization"></label>
        <label>Subject<select name="topic"><option>General enquiry</option><option>Product / quotation</option><option>Investment</option><option>Careers</option>{contact_opts}</select></label>
      </div>
      <label>Message<textarea name="message" rows="5" required></textarea></label>
      <button class="btn" type="submit">Send message {ARROW}</button>
      <p class="form__note" data-form-note aria-live="polite"></p>
    </form>
  </div>
</section>
"""
    title = "MABNA Holding | Industry, Investment and a Shared Horizon"
    desc = "MABNA Holding connects mineral and metal trading, knowledge-based investment, industrial production, renewable energy and mining across seven group companies."
    return head(title, desc, base) + header(base, True) + body + footer(base)


# ------------------------------------------------------------- company pages

def build_company(i, c):
    base = "../"
    prev_c = COMPANIES[i - 1]
    next_c = COMPANIES[(i + 1) % len(COMPANIES)]
    areas = [BUSINESS[a] for a in c["areas"]]
    area_names = " · ".join(a["name"] for a in areas)
    chips = "".join(f'<li>{E(a["name"])}</li>' for a in areas)
    about = "".join(f'<p class="reveal">{E(p)}</p>' for p in c["about"])
    acts = "".join(f'<li class="reveal" style="--d:{k}"><b>{k + 1:02d}</b>{E(a)}</li>' for k, a in enumerate(c["activities"]))

    projs = [p for p in PROJECTS if p["company"] == c["slug"]]
    if projs:
        proj_html = f"""<section class="section">
  <div class="wrap">
    <div class="sec-head"><div><p class="eyebrow reveal">On the ground</p><h2 class="reveal">Projects</h2></div>
    <a class="link reveal" href="../index.html#projects">Full project atlas {ARROW}</a></div>
    <ul class="projects projects--wide">{"".join(project_card(p, base, k) for k, p in enumerate(projs))}</ul>
  </div>
</section>"""
    else:
        proj_html = ""

    prods = [(k, p) for k, p in enumerate(PRODUCTS) if p["company"] == c["slug"]]
    if prods:
        prod_html = f"""<section class="section section--tint">
  <div class="wrap">
    <div class="sec-head"><div><p class="eyebrow reveal">Portfolio</p><h2 class="reveal">Products</h2></div>
    <a class="link reveal" href="../index.html#products">All group products {ARROW}</a></div>
    <ul class="products products--few">{"".join(product_card(p, k, base) for k, p in prods)}</ul>
  </div>
</section>"""
    else:
        prod_html = ""

    others = "".join(company_tile(o, base, "co-tile co-tile--sm") for o in COMPANIES if o is not c)
    short = f'<span class="co-hero__short">{E(c["short"])}</span>' if c.get("short") else ""

    body = f"""
<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="../index.html">Home</a><span>/</span><a href="../index.html#companies">Companies</a><span>/</span><span aria-current="page">{E(c["name"])}</span></nav>

<section class="co-hero">
  <div class="wrap co-hero__in">
    <div class="co-hero__copy">
      <div class="co-hero__logo reveal"><img src="../assets/img/logos/{c["slug"]}.png" alt="{E(c["name"])} logo" class="ink">{short}</div>
      <p class="eyebrow reveal">{E(area_names)}</p>
      <h1 class="reveal" style="--d:1">{E(c["name"])}</h1>
      <p class="co-hero__tag reveal" style="--d:2">{E(c["tagline"])}</p>
      <p class="lead reveal" style="--d:3">{E(c["intro"])}</p>
      <div class="hero__cta reveal" style="--d:4">
        <a class="btn" href="../index.html#contact" data-topic="{E(c["name"])}">Contact the company {ARROW}</a>
        <a class="link" href="#overview">Company overview</a>
      </div>
    </div>
    {panels(c["panels"], base, "panels panels--co")}
  </div>
</section>

<section class="facts">
  <dl class="wrap facts__in">
    <div class="reveal"><dt>Business area</dt><dd>{E(area_names)}</dd></div>
    <div class="reveal" style="--d:1"><dt>Region</dt><dd>{E(c["region"])}</dd></div>
    <div class="reveal" style="--d:2"><dt>Projects</dt><dd>{len(projs) if projs else "Group-wide"}</dd></div>
    <div class="reveal" style="--d:3"><dt>Group</dt><dd>MABNA Holding</dd></div>
  </dl>
</section>

<section class="section" id="overview">
  <div class="wrap overview">
    <div class="overview__main">
      <p class="eyebrow reveal">About the company</p>
      <h2 class="reveal">Overview</h2>
      {about}
      <ul class="tags tags--line reveal">{chips}</ul>
    </div>
    <aside class="overview__side">
      <h3 class="reveal">What we do</h3>
      <ol class="acts">{acts}</ol>
    </aside>
  </div>
</section>

<section class="quote">
  <img src="../assets/img/{c["feature"]}" alt="" loading="lazy">
  <div class="wrap quote__in"><blockquote class="reveal"><p>&ldquo;{E(c["quote"])}&rdquo;</p><footer>{E(c["name"])}</footer></blockquote></div>
</section>

{proj_html}
{prod_html}

<section class="section">
  <div class="wrap">
    <div class="sec-head"><div><p class="eyebrow reveal">The MABNA group</p><h2 class="reveal">Other group companies</h2></div></div>
    <ul class="co-grid co-grid--sm">{others}</ul>
    <nav class="pager" aria-label="Company navigation">
      <a href="{prev_c["slug"]}.html" class="pager__prev"><small>&larr; Previous</small>{E(prev_c["name"])}</a>
      <a href="{next_c["slug"]}.html" class="pager__next"><small>Next &rarr;</small>{E(next_c["name"])}</a>
    </nav>
  </div>
</section>

<section class="cta">
  <div class="wrap cta__in">
    <h2 class="reveal">Working with {E(c["name"])}</h2>
    <p class="reveal">Tell us about your needs. Your message reaches the company through MABNA Holding.</p>
    <a class="btn btn--light reveal" href="../index.html#contact" data-topic="{E(c["name"])}">Get in touch {ARROW}</a>
  </div>
</section>
"""
    title = f"{c['name']} | MABNA Holding"
    return head(title, c["intro"], base) + header(base, False) + body + footer(base)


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
