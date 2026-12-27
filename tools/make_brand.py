"""Generate the brand files in assets/img/brand/ from tools/brand.py.

Usage: python3 tools/make_brand.py
Writes logo.svg, logo-light.svg, favicon.svg, then rasterises favicon-32.png, apple-touch-icon.png,
logo.png and the social sharing image (assets/img/og-image.jpg) with Playwright (node).
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brand import emblem_file, khatam_tile  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "assets", "img", "brand")
NAVY, BRASS, BRASS_HI, IVORY = "#0c1a30", "#b38a4d", "#c9a467", "#f4f0e7"


def write(name, text):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", "assets/img/brand/" + name)


def og_html():
    pattern = "data:image/svg+xml," + khatam_tile(88).replace("#", "%23").replace("%2523", "%23")
    img = "file://" + os.path.join(ROOT, "assets", "img", "hero", "molten-steel.webp")
    em = emblem_file(IVORY, BRASS_HI)
    return f"""<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..500;1,6..72,400&family=Geist:wght@400..600&family=Markazi+Text:wght@700&display=swap">
<style>
*{{margin:0;box-sizing:border-box}} body{{width:1200px;height:630px;overflow:hidden;background:{NAVY};color:{IVORY};font-family:Geist}}
.photo{{position:absolute;inset:0 0 0 auto;width:600px;background:url('{img}') center/cover}}
.photo::after{{content:"";position:absolute;inset:0;background:linear-gradient(90deg,{NAVY} 0%,rgba(12,26,48,.7) 30%,rgba(12,26,48,.1) 100%)}}
.pat{{position:absolute;inset:0;width:600px;background:{BRASS_HI};opacity:.09;-webkit-mask:url("{pattern}") 0 0/88px;
  -webkit-mask-composite:source-in}}
.pat::after{{content:""}}
.fade{{position:absolute;inset:0;width:600px;background:linear-gradient(90deg,rgba(12,26,48,0) 60%,{NAVY} 100%)}}
.in{{position:absolute;left:84px;top:78px;right:470px;bottom:70px;display:flex;flex-direction:column}}
.lock{{display:flex;align-items:center;gap:20px}} .lock svg{{width:68px;height:68px}}
.wm b{{display:block;font:500 40px/1 Newsreader;letter-spacing:.16em}} .wm small{{display:block;font:500 12px/1 Geist;letter-spacing:.62em;margin-top:10px;color:rgba(244,240,231,.7)}}
h1{{font:400 60px/1.04 Newsreader;letter-spacing:-.02em;margin-top:auto}} h1 em{{color:{BRASS_HI}}}
.foot{{display:flex;align-items:center;gap:18px;margin-top:34px;font:500 15px Geist;letter-spacing:.14em;text-transform:uppercase;color:rgba(244,240,231,.72)}}
.foot i{{width:36px;height:1px;background:{BRASS_HI}}} .fa{{font:700 40px/1 'Markazi Text';color:{BRASS_HI};padding-left:24px;margin-left:6px;border-left:1px solid rgba(244,240,231,.25)}}
</style></head><body><div class="photo"></div><div class="pat"></div><div class="fade"></div>
<div class="in"><div class="lock">{em}<div class="wm"><b>MABNA</b><small>HOLDING</small></div><span class="fa">مبنا</span></div>
<h1>Building the foundations of <em>tomorrow’s industry.</em></h1>
<div class="foot"><i></i>Mining · Metals · Energy · Materials</div></div></body></html>"""


def main():
    os.makedirs(OUT, exist_ok=True)
    write("logo.svg", emblem_file(NAVY, BRASS))
    write("logo-light.svg", emblem_file(IVORY, BRASS_HI))
    write("favicon.svg", emblem_file(IVORY, BRASS_HI, bg=NAVY, pad=22))
    og = os.path.join(OUT, "og.html")
    with open(og, "w", encoding="utf-8") as f:
        f.write(og_html())
    jobs = [
        {"svg": os.path.join(OUT, "favicon.svg"), "out": os.path.join(OUT, "favicon-32.png"), "w": 32, "h": 32},
        {"svg": os.path.join(OUT, "favicon.svg"), "out": os.path.join(OUT, "apple-touch-icon.png"), "w": 180, "h": 180},
        {"svg": os.path.join(OUT, "logo.svg"), "out": os.path.join(OUT, "logo.png"), "w": 512, "h": 512},
        {"html": og, "out": os.path.join(ROOT, "assets", "img", "og-image.jpg"), "w": 1200, "h": 630},
    ]
    subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "render_brand.js"),
                    json.dumps(jobs)], check=True)
    os.remove(og)


if __name__ == "__main__":
    main()
