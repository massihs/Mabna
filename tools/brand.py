"""MABNA brand assets shared by the site generator: emblem, icons and patterns.

Every drawing is plain SVG so it scales, follows the text colour (currentColor) and
needs no image request. Parts with class "a" take the accent colour (brass).
"""

# ------------------------------------------------------------------ emblem
# A pyramid of three strata (mabna = foundation; geological layers; the value chain)
# with a brass apex and a Persian pointed arch, a gateway, cut into its base.
EMBLEM_APEX = "M50 4L63.39 29.67H36.61Z"
EMBLEM_BODY = ("M32.7 37.17H67.3L80.7 62.83H19.3Z"
               "M15.39 70.33H84.61L98 96H2Z"
               "M41 96V85.93A12.5 12.5 0 0 1 50 73.93A12.5 12.5 0 0 1 59 85.93V96Z")


def emblem(cls="", title=""):
    t = f"<title>{title}</title>" if title else ""
    role = 'role="img"' if title else 'aria-hidden="true"'
    return (f'<svg class="emblem {cls}" viewBox="0 0 100 100" {role}>{t}'
            f'<path class="emblem__apex" d="{EMBLEM_APEX}"/>'
            f'<path class="emblem__body" fill-rule="evenodd" d="{EMBLEM_BODY}"/></svg>')


def emblem_file(body="#0c1a30", apex="#b38a4d", bg=None, pad=0):
    """Stand-alone SVG of the emblem (favicon, logo files). pad is in emblem units (100 = full size)."""
    s = 100 + 2 * pad
    rect = f'<rect x="{-pad}" y="{-pad}" width="{s}" height="{s}" rx="{s * .2:.0f}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {s} {s}">{rect}'
            f'<path fill="{apex}" d="{EMBLEM_APEX}"/><path fill="{body}" fill-rule="evenodd" d="{EMBLEM_BODY}"/></svg>')


# ------------------------------------------------------------------ icons (24 x 24, 1.5 stroke)
ICONS = {
    # interface
    "arrow-r": '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
    "arrow-l": '<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>',
    "arrow-ur": '<path d="M7 17L17 7M9 7h8v8"/>',
    "chev": '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>',
    "chev-r": '<path d="M9.5 6.5l5.5 5.5-5.5 5.5"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "pin": '<path d="M12 21.2s-6.8-5.9-6.8-11.4a6.8 6.8 0 0 1 13.6 0c0 5.5-6.8 11.4-6.8 11.4z"/><circle class="a" cx="12" cy="9.8" r="2.4"/>',
    "mail": '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path class="a" d="M3.5 6.5l8.5 6.2 8.5-6.2"/>',
    "globe": '<circle cx="12" cy="12" r="8.8"/><path d="M3.4 12h17.2M12 3.2c2.4 2.4 3.6 5.3 3.6 8.8s-1.2 6.4-3.6 8.8c-2.4-2.4-3.6-5.3-3.6-8.8S9.6 5.6 12 3.2z"/>',
    "check": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    "phone": '<path d="M5 4.5h3.5l1.5 4-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2 4 1.5V19a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 6.1 1.5 1.5 0 0 1 5 4.5z"/>',

    # business areas
    "mining": '<path d="M2.5 20.5L9.4 7.2l3.4 5.6 2.8-3.9 5.9 11.6z"/><path class="a" d="M6.3 15.8h11.9M4.6 18.5h15.3"/>',
    "industrial": '<path d="M3 20.5h18M4.5 20.5v-9l4.5 3v-3l4.5 3v-3l3 2V4.5h3v16"/><path class="a" d="M8 17.5h2M12.5 17.5h2"/>',
    "investment": '<path d="M12 2.9l7.9 4.55v9.1L12 21.1l-7.9-4.55v-9.1z"/><path class="a" d="M12 12V7.4M12 12l4 2.3M12 12l-4 2.3"/><circle class="a" cx="12" cy="12" r="1.3"/>',
    "energy": '<path d="M3.5 11.5h12l3 7.5h-12zM9.5 11.5l3 7.5M5 15.25h12M12 19v2.5M9 21.5h6"/><circle class="a" cx="18.5" cy="5.5" r="2.3"/><path class="a" d="M18.5 1.5v.6M22.5 5.5h-.6M21.3 2.7l-.4.4M15.7 2.7l.4.4"/>',
    "trading": '<path d="M2.5 15h19l-2.4 4.8H4.9z"/><path d="M17.5 15V8.5h2.5V15M4.5 15v-3h4v3M8.5 15v-3h4v3"/><path class="a" d="M6.5 12V9h4v3"/><path class="a" d="M3 22c1.5 0 1.5-.8 3-.8s1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8" stroke-width="1.2"/>',

    # pillars and capabilities
    "link": '<circle cx="4.8" cy="16" r="2.3"/><circle class="a" cx="12" cy="8" r="2.3"/><circle cx="19.2" cy="16" r="2.3"/><path d="M6.4 14.3l4-4.6M13.6 9.7l4 4.6M7.1 16h9.8"/>',
    "clock": '<path d="M3 20.5h18M4.5 18h15M12 3.5l8.5 4.5h-17z"/><path class="a" d="M7 10.5v5M12 10.5v5M17 10.5v5"/>',
    "shield": '<path d="M12 3l7.5 2.8v5.6c0 4.6-3.2 8.1-7.5 9.4-4.3-1.3-7.5-4.8-7.5-9.4V5.8z"/><path class="a" d="M12 16.5V11m0 1.6c0-2 1.4-3.4 3.4-3.4 0 2-1.4 3.4-3.4 3.4zm0 0c0-1.7-1.2-2.9-2.9-2.9 0 1.7 1.2 2.9 2.9 2.9z"/>',
    "ship": '<path d="M2.5 15h19l-2.4 4.8H4.9z"/><path d="M17.5 15V8.5h2.5V15M4.5 15v-3h4v3M8.5 15v-3h4v3"/><path class="a" d="M6.5 12V9h4v3"/>',
    "layers": '<path class="a" d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12.2l8.5 4.5 8.5-4.5M3.5 16.2l8.5 4.5 8.5-4.5"/>',
    "bolt": '<path d="M13.2 2.8L5 13.6h6.3l-1 7.6 8.2-10.8h-6.3z"/><path class="a" d="M20.5 4.5l-1.8 1.8M21.5 9h-2"/>',
    "factory": '<path d="M3 20.5h18M4.5 20.5v-9l4.5 3v-3l4.5 3v-3l3 2V4.5h3v16"/><path class="a" d="M8 17.5h2M12.5 17.5h2"/>',
    "circle": '<circle cx="8" cy="15.5" r="4.5"/><circle cx="16.5" cy="15.5" r="4"/><circle class="a" cx="12.3" cy="7.5" r="3.8"/>',
    "tool": '<path d="M14.6 3.6a4.6 4.6 0 0 0-4.9 6.3L3.5 16.1a1.9 1.9 0 0 0 2.7 2.7l6.2-6.2a4.6 4.6 0 0 0 6.3-4.9l-2.6 2.6-2.4-.3-.3-2.4z"/><circle class="a" cx="5.2" cy="17.4" r=".2"/>',
    "mountain": '<path d="M2.5 20.5L9.4 7.2l3.4 5.6 2.8-3.9 5.9 11.6z"/><path class="a" d="M6.3 15.8h11.9M4.6 18.5h15.3"/>',
    "sun": '<circle class="a" cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    "people": '<circle cx="9" cy="8" r="3.5"/><path d="M2.8 20c.6-3.4 3.2-5.6 6.2-5.6s5.6 2.2 6.2 5.6"/><path class="a" d="M15.5 4.8a3.3 3.3 0 0 1 0 6.4M17.6 14.6c2 .7 3.3 2.6 3.6 5.4"/>',
    "atom": '<ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/><circle class="a" cx="12" cy="12" r="1.4"/>',
    "flask": '<path d="M9 3.5h6M10 3.5v6l-5.6 9.4A1.4 1.4 0 0 0 5.6 21h12.8a1.4 1.4 0 0 0 1.2-2.1L14 9.5v-6"/><path class="a" d="M7.2 15.5h9.6"/>',
    "arrow": '<path d="M4 20.5v-4M9 20.5v-6.5M14 20.5v-9M19 20.5V9"/><path class="a" d="M4 11.5l5-4 4 2.5 6.5-6M15 4h4.5v4.5"/>',
    "flame": '<path d="M12 21.5a6.8 6.8 0 0 0 6.8-6.8c0-4-2.9-6-3.9-9.2-1 1.9-2 2.9-3.9 2.9 0-1.9-1-3.9-1.9-5.9-1 3.9-3.9 6.8-3.9 12.1a6.8 6.8 0 0 0 6.8 6.9z"/><path class="a" d="M12 21.5a2.8 2.8 0 0 1-2.8-2.8c0-2 1.4-3 2.8-4.9 1.4 1.9 2.8 2.9 2.8 4.9a2.8 2.8 0 0 1-2.8 2.8z"/>',
    "leaf": '<path d="M5 20.5c0-8.9 5.9-14.8 15.5-15.7-1 9.6-6.9 15.7-15.5 15.7z"/><path class="a" d="M5 20.5l8-8"/>',
    "cap": '<path d="M2 9.5L12 4.5l10 5-10 5z"/><path class="a" d="M6 11.5v4.5c3 2 9 2 12 0v-4.5"/><path d="M22 9.5v5.5"/>',
    "briefcase": '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M8.5 7V5.2c0-.9.7-1.7 1.7-1.7h3.6c1 0 1.7.8 1.7 1.7V7"/><path class="a" d="M3 12.5h18M12 11v3"/>',
    "chart": '<path d="M3.5 3.5v17h17"/><path class="a" d="M7.5 15l4-4.5 3 3 5-6"/>',
    "box": '<path d="M20.5 7.8L12 3.3 3.5 7.8v8.4l8.5 4.5 8.5-4.5z"/><path class="a" d="M3.8 8l8.2 4.4L20.2 8M12 12.4v8.1"/>',
    "star8": '<path d="M12 2.5l2.7 2.8h3.9v3.9l2.9 2.8-2.9 2.8v3.9h-3.9L12 21.5l-2.7-2.8H5.4v-3.9L2.5 12l2.9-2.8V5.3h3.9z"/>',
}
DIRECTIONAL = {"arrow-r", "arrow-l", "arrow-ur", "chev-r"}  # mirrored on right-to-left pages
BUSINESS_ICON = {"mining": "mining", "industrial": "industrial", "investment": "investment",
                 "energy": "energy", "trading": "trading"}


# ------------------------------------------------------------------ patterns
def khatam_tile(s=88, w=1):
    """Square tile of the star-and-cross (khatam) pattern: eight-point stars on a square lattice,
    the spaces between them forming crosses. Drawn as outlines, used as a CSS mask."""
    import math
    R = s / 2
    rin = R * math.cos(math.radians(45)) / math.cos(math.radians(22.5))

    def star(cx, cy):
        pts = []
        for k in range(16):
            r = R if k % 2 == 0 else rin
            a = math.radians(k * 22.5)
            pts.append(f"{cx + r * math.cos(a):.2f},{cy + r * math.sin(a):.2f}")
        return f'<polygon points="{" ".join(pts)}"/>'
    stars = "".join(star(x, y) for x in (0, s) for y in (0, s))
    return (f"<svg xmlns='http://www.w3.org/2000/svg' width='{s}' height='{s}' viewBox='0 0 {s} {s}'>"
            f"<g fill='none' stroke='%23000' stroke-width='{w}'>{stars.replace(chr(34), chr(39))}</g></svg>")


STAR8 = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M12 1l3.2 3.3h4.5v4.5L23 12l-3.3 3.2v4.5h-4.5"
         "L12 23l-3.2-3.3H4.3v-4.5L1 12l3.3-3.2V4.3h4.5z'/></svg>")
