"""Catalogue anglais : pour chaque article français déjà récupéré, cherche l'article anglais correspondant
(liens inter-langues Wikipédia) et écrit tools/themes_source_en.json.

Usage : PYTHONIOENCODING=utf-8 python tools/make_en_catalog.py
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "CachepedieBuilder/1.0 (usage personnel)"
API = "https://fr.wikipedia.org/w/api.php"
LABELS = {
    "animaux": ("Animals", "🦊"), "geographie": ("Countries & cities", "🌍"), "histoire": ("Historical figures", "👑"),
    "sciences": ("Science", "🔬"), "corps": ("Human body & health", "🫀"), "cinema": ("Movies, series & comics", "🎬"),
    "musique": ("Music", "🎸"), "sport": ("Sports", "⚽"), "cuisine": ("Food & cooking", "🥐"),
    "monuments": ("Monuments & places", "🗼"), "mythologie": ("Myths & legends", "⚡"), "objets": ("Inventions & objects", "💡"),
    "jeux": ("Video games & games", "🎮"), "litterature": ("Literature", "📚"), "celebrites": ("Celebrities", "⭐"),
    "france": ("France", "🇫🇷"), "espace": ("Space", "🚀"), "animation": ("Cartoons & comics", "📺"),
    "marques": ("Brands & companies", "🏷️"), "metiers": ("Jobs", "🧑‍🔧"), "fetes": ("Holidays & traditions", "🎉"),
    "series": ("TV series", "🍿"), "television": ("Television & radio", "📡"), "aviation": ("Aviation", "✈️"),
    "transports": ("Transport", "🚆"), "art": ("Art & painting", "🎨"), "informatique": ("Computing & internet", "💻"),
    "nature": ("Nature & landscapes", "🌿"), "guerres": ("Wars & battles", "⚔️"), "religions": ("Religions & beliefs", "🕊️"),
    "mode": ("Fashion & beauty", "👗"),
}


def api(params):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": "2"})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            wait = 15 * (attempt + 1)
            print("  retry", attempt, e, "attente", wait, "s", file=sys.stderr, flush=True)
            time.sleep(wait)
    raise RuntimeError("API injoignable")


def main():
    out = {}
    for f in sorted((ROOT / "data" / "articles").glob("*.json")):
        key = f.stem
        if key not in LABELS:
            continue
        arts = json.loads(f.read_text(encoding="utf-8"))
        wikis = [a["wiki"] for a in arts]
        en_of = {}
        for b in range(0, len(wikis), 50):
            batch = wikis[b:b + 50]
            q = api({"action": "query", "titles": "|".join(batch), "prop": "langlinks", "lllang": "en", "lllimit": "max"})["query"]
            for p in q["pages"]:
                for ll in p.get("langlinks", []):
                    en_of[p["title"]] = ll["title"]
            time.sleep(0.5)
        titles, seen = [], set()
        for w in wikis:
            t = en_of.get(w)
            if t and t not in seen:
                seen.add(t); titles.append(t)
        label, emoji = LABELS[key]
        out[key] = {"label": label, "emoji": emoji, "articles": titles}
        print(f"{key}: {len(titles)}/{len(wikis)}", flush=True)
    (ROOT / "tools" / "themes_source_en.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
