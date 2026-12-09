"""Reconstruit data/themes.json à partir des fichiers data/articles/*.json déjà présents.

Permet de publier une mise à jour pendant que build_articles.py tourne encore.
"""
import json
from pathlib import Path

import os
ROOT = Path(__file__).resolve().parent.parent
LANG = os.environ.get("LANG_CODE", "fr")
DATA = ROOT / "data" if LANG == "fr" else ROOT / "data" / LANG
src = json.loads((ROOT / "tools" / ("themes_source.json" if LANG == "fr" else f"themes_source_{LANG}.json")).read_text(encoding="utf-8"))
index = {}
for key, theme in src.items():
    f = DATA / "articles" / f"{key}.json"
    if not f.exists():
        continue
    arts = json.loads(f.read_text(encoding="utf-8"))
    if arts and all("src" in a for a in arts):
        index[key] = {"label": theme["label"], "emoji": theme["emoji"], "count": len(arts)}
(DATA / "themes.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")
print({k: v["count"] for k, v in index.items()})
