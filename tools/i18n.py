"""Interface strings for every language of the site (en is the default), read from content/ui.json.

Persian strings use Persian letters (ی ک), the half-space (ZWNJ) inside words
and «هٔ» for the ezafe after a silent «ه».
Digits are converted to Persian digits by the build script.
A string missing in Persian falls back to English.
"""
from store import UI_DATA


def _merge(base, over):
    out = dict(base)
    for k, v in over.items():
        out[k] = _merge(base[k], v) if isinstance(v, dict) and isinstance(base.get(k), dict) else v
    return out


UI = {"en": UI_DATA["en"]}
for _lang, _strings in UI_DATA.items():
    if _lang != "en":
        UI[_lang] = _merge(UI_DATA["en"], {k: v for k, v in _strings.items() if v not in ("", [], None)})
