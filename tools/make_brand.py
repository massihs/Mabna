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
from brand import emblem_file  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "assets", "img", "brand")
NAVY, COPPER, COPPER_HI, IVORY = "#0e2340", "#b65a26", "#e0884e", "#f3f5f8"


def write(name, text):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote", "assets/img/brand/" + name)


def og_html():
    img = "file://" + os.path.join(ROOT, "assets", "img", "hero", "molten-steel.webp")
    em = emblem_file(IVORY, COPPER_HI)
    return f"""<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400..700&family=Vazirmatn:wght@700&display=swap">
<style>
*{{margin:0;box-sizing:border-box}} body{{width:1200px;height:630px;overflow:hidden;background:{NAVY};color:{IVORY};font-family:'Libre Franklin'}}
.photo{{position:absolute;inset:0 0 0 auto;width:560px;background:url('{img}') center/cover}}
.photo::after{{content:"";position:absolute;inset:0;background:linear-gradient(90deg,{NAVY} 0%,rgba(14,35,64,.55) 35%,rgba(14,35,64,.05) 100%)}}
.in{{position:absolute;left:84px;top:80px;right:500px;bottom:76px;display:flex;flex-direction:column}}
.lock{{display:flex;align-items:center;gap:20px}} .lock svg{{width:64px;height:64px}}
.wm b{{display:block;font:700 38px/1 'Libre Franklin';letter-spacing:.16em}} .wm small{{display:block;font:600 12px/1 'Libre Franklin';letter-spacing:.56em;margin-top:10px;color:rgba(243,245,248,.7)}}
.fa{{font:700 34px/1 Vazirmatn;color:{COPPER_HI};padding-left:22px;margin-left:6px;border-left:1px solid rgba(243,245,248,.25)}}
h1{{font:600 54px/1.1 'Libre Franklin';letter-spacing:-.025em;margin-top:auto}}
.foot{{display:flex;align-items:center;gap:16px;margin-top:30px;font:600 15px 'Libre Franklin';letter-spacing:.12em;text-transform:uppercase;color:rgba(243,245,248,.72)}}
.foot i{{width:32px;height:2px;background:{COPPER_HI}}}
</style></head><body><div class="photo"></div>
<div class="in"><div class="lock">{em}<div class="wm"><b>MABNA</b><small>HOLDING</small></div><span class="fa">مبنا</span></div>
<h1>Iron, steel, copper and industrial minerals, from mine to market.</h1>
<div class="foot"><i></i>Mining · Metals · Energy · Materials</div></div></body></html>"""


def main():
    os.makedirs(OUT, exist_ok=True)
    write("logo.svg", emblem_file(NAVY, COPPER))
    write("logo-light.svg", emblem_file(IVORY, COPPER_HI))
    write("favicon.svg", emblem_file(IVORY, COPPER_HI, bg=NAVY, pad=22))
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
