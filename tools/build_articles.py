"""Récupère les articles Wikipédia FR de chaque thème et écrit data/themes.json + data/articles/<theme>.json.

Usage : python tools/build_articles.py
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
import os
LANG = os.environ.get("LANG_CODE", "fr")  # fr (défaut) ou en
SRC = ROOT / "tools" / ("themes_source.json" if LANG == "fr" else f"themes_source_{LANG}.json")
OUT = ROOT / "data" if LANG == "fr" else ROOT / "data" / LANG
API = f"https://{LANG}.wikipedia.org/w/api.php"
UA = "CachepedieBuilder/1.0 (usage personnel)"
TARGET_WORDS = 380  # longueur visée du texte à deviner


def api(params):
    params = {**params, "format": "json", "formatversion": "2"}
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(8):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            wait = 15 * (attempt + 1)
            if getattr(e, "headers", None) and e.headers.get("retry-after", "").isdigit():
                wait = max(wait, int(e.headers["retry-after"]))
            print("  retry", attempt, e, "attente", wait, "s", file=sys.stderr, flush=True)
            time.sleep(wait)
    raise RuntimeError("API injoignable")


def clean_text(raw):
    lines = []
    count = 0
    for line in raw.split("\n"):
        line = line.strip()
        if not line:
            continue
        m = re.match(r"^(=+)\s*(.*?)\s*=+$", line)
        if m:
            title = m.group(2)
            if re.search(r"(Notes|Références|Voir aussi|Bibliographie|Liens externes|Annexes|References|See also|Further reading|External links|Bibliography|Sources|Footnotes)", title, re.I):
                break
            if count >= TARGET_WORDS:
                break
            lines.append({"h": len(m.group(1)) - 1, "t": title})
            continue
        # retire les prononciations API et parenthèses vides
        line = re.sub(r"\(\s*[;,]?\s*\)", "", line)
        line = re.sub(r"\s{2,}", " ", line)
        if len(line) < 25:
            continue
        lines.append({"h": 0, "t": line})
        count += len(line.split())
        if count >= TARGET_WORDS:
            break
    # supprime les titres de section orphelins à la fin
    while lines and lines[-1]["h"]:
        lines.pop()
    return lines


def display_title(src):
    """Titre à deviner : le nom court de la liste, sans la précision entre parenthèses."""
    return re.sub(r"\s*\(.*?\)\s*$", "", src).strip()


def fix_titles(arts, sources):
    """Anciennes données : titre canonique → nom court de la liste source."""
    canon_of = {}
    for b in range(0, len(sources), 50):
        batch = sources[b:b + 50]
        q = api({"action": "query", "titles": "|".join(batch), "redirects": 1})["query"]
        redir = {r["from"]: r["to"] for r in q.get("redirects", [])}
        redir.update({n["from"]: n["to"] for n in q.get("normalized", [])})
        for t in batch:
            canon_of[redir.get(redir.get(t, t), redir.get(t, t))] = t
        time.sleep(1)
    for a in arts:
        canon = a.get("wiki", a["title"])
        a["wiki"] = canon
        a["src"] = canon_of.get(canon, canon)
        a["title"] = display_title(a["src"])
        if a["title"] != canon:
            print(f"  titre : {canon} -> {a['title']}", flush=True)


def main():
    themes = json.loads(SRC.read_text(encoding="utf-8"))
    (OUT / "articles").mkdir(parents=True, exist_ok=True)
    index = {}
    for key, theme in themes.items():
        print(f"== {theme['label']}", flush=True)
        done_file = OUT / "articles" / f"{key}.json"
        arts = []
        if done_file.exists():
            arts = json.loads(done_file.read_text(encoding="utf-8"))
            if any("src" not in x for x in arts):
                fix_titles(arts, theme["articles"])
        have = {x["src"] for x in arts}
        seen = {x["wiki"] for x in arts}
        titles = [t for t in theme["articles"] if t not in have]
        if titles:
            print(f"  {len(titles)} article(s) à récupérer", flush=True)
        for b in range(0, len(titles), 20):
            batch = titles[b:b + 20]
            d = api({
                "action": "query", "titles": "|".join(batch), "redirects": 1,
                "prop": "extracts|description|pageimages", "exintro": 1, "exlimit": 20,
                "explaintext": 1, "exsectionformat": "wiki",
                "piprop": "thumbnail", "pithumbsize": 400, "pilimit": 20,
            })
            q = d["query"]
            redir = {r["from"]: r["to"] for r in q.get("redirects", [])}
            redir.update({n["from"]: n["to"] for n in q.get("normalized", [])})
            pages = {pg["title"]: pg for pg in q["pages"]}
            for t in batch:  # garde l'ordre de la liste source
                canon = redir.get(redir.get(t, t), redir.get(t, t))
                page = pages.get(canon)
                if not page or page.get("missing"):
                    print("  !! introuvable :", t)
                    continue
                if canon in seen:
                    continue
                seen.add(canon)
                paras = clean_text(page.get("extract", ""))
                words = sum(len(x["t"].split()) for x in paras if not x["h"])
                if words < 220:  # intro courte : on prend le début de l'article complet
                    time.sleep(1)
                    full = api({"action": "query", "titles": canon, "prop": "extracts",
                                "explaintext": 1, "exsectionformat": "wiki"})["query"]["pages"][0]
                    paras = clean_text(full.get("extract", ""))
                    words = sum(len(x["t"].split()) for x in paras if not x["h"])
                if words < 60:
                    print("  !! trop court :", canon, words)
                    continue
                arts.append({
                    "src": t,
                    "title": display_title(t),
                    "wiki": canon,
                    "desc": page.get("description", ""),
                    "image": page.get("thumbnail", {}).get("source", ""),
                    "paras": paras,
                })
                print(f"  ok {canon} ({words} mots)", flush=True)
            time.sleep(1)
            done_file.write_text(json.dumps(arts, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        (OUT / "articles" / f"{key}.json").write_text(
            json.dumps(arts, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        index[key] = {"label": theme["label"], "emoji": theme["emoji"], "count": len(arts)}
    (OUT / "themes.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
