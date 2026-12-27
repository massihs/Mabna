"""Reads the editable content of the site (content/*.json).

The JSON files are the single source of truth. They are edited through the
admin page (/admin/) or by hand. A translatable value is stored as
{"en": ..., "fa": ...}; an empty Persian value falls back to English.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")


def load(name):
    with open(os.path.join(CONTENT, name), encoding="utf-8") as f:
        return json.load(f)


def empty(v):
    return v is None or v == "" or v == [] or v == {}


def pick(v, lang):
    """The value of a translatable field in one language (English when missing)."""
    if isinstance(v, dict) and "en" in v:
        if lang != "en" and not empty(v.get(lang)):
            return v[lang]
        return v["en"]
    return v


SITE_DATA = load("site.json")
UI_DATA = load("ui.json")
