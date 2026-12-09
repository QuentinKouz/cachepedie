"""Construit data/vocab.txt + data/vectors.bin à partir des vecteurs fastText FR (cc.fr.300.vec).

Usage : python tools/build_vectors.py chemin/vers/cc.fr.200k.vec
Garde les mots fréquents + tous les mots des articles, réduit à DIM dimensions (ACP), quantifie en int8.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
import os
LANG = os.environ.get("LANG_CODE", "fr")
DATA = ROOT / "data" if LANG == "fr" else ROOT / "data" / LANG
DIM = int(os.environ.get("DIM", 128))
TOP = 50000
WORD_RE = re.compile(r"^[a-zàâäçéèêëîïôöùûüÿœæñ]+(?:-[a-zàâäçéèêëîïôöùûüÿœæñ]+)*$" if LANG == "fr" else r"^[a-z]+(?:-[a-z]+)*$")
TOKEN_RE = re.compile(r"[A-Za-zÀ-ÖØ-öø-ÿœŒæÆ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿœŒæÆ]+)*")


def article_words():
    words = set()
    for f in (DATA / "articles").glob("*.json"):
        for art in json.loads(f.read_text(encoding="utf-8")):
            texts = [art["title"]] + [p["t"] for p in art["paras"]]
            for t in texts:
                for w in TOKEN_RE.findall(t):
                    words.add(w.lower())
                    for part in w.lower().split("-"):
                        words.add(part)
    return words


def main(path):
    needed = article_words()
    print("mots dans les articles :", len(needed))
    words, vecs = [], []
    seen = set()
    with open(path, encoding="utf-8", errors="ignore") as f:
        f.readline()
        for i, line in enumerate(f):
            parts = line.rstrip().split(" ")
            if len(parts) != 301:
                continue
            w = parts[0].lower()
            if w in seen or not WORD_RE.match(w):
                continue
            if len(words) >= TOP and w not in needed:
                continue
            seen.add(w)
            words.append(w)
            vecs.append(np.asarray(parts[1:], dtype=np.float32))
    X = np.stack(vecs)
    print("vocabulaire :", len(words))
    covered = len(needed & seen)
    print(f"couverture des mots d'articles : {covered}/{len(needed)}")
    # normalisation, centrage, ACP
    X /= np.linalg.norm(X, axis=1, keepdims=True) + 1e-8
    mean = X.mean(axis=0)
    Xc = X - mean
    _, s, vt = np.linalg.svd(Xc[:40000], full_matrices=False)
    var = (s[:DIM] ** 2).sum() / (s ** 2).sum()
    print(f"variance conservée : {var:.1%}")
    Y = Xc @ vt[:DIM].T
    Y /= np.linalg.norm(Y, axis=1, keepdims=True) + 1e-8
    # échelle par vecteur (le navigateur renormalise de toute façon) : meilleure précision en int8
    Q = np.clip(np.round(Y * (127 / np.abs(Y).max(axis=1, keepdims=True))), -127, 127).astype(np.int8)
    (DATA / "vectors.bin").write_bytes(Q.tobytes())
    (DATA / "vocab.txt").write_text("\n".join(words), encoding="utf-8", newline="\n")
    (DATA / "vectors.json").write_text(json.dumps({"dim": DIM, "count": len(words)}))

    # petit contrôle qualité
    Qf = Q.astype(np.float32)
    Qf /= np.linalg.norm(Qf, axis=1, keepdims=True)
    idx = {w: i for i, w in enumerate(words)}
    for probe in (["chat", "roi", "volcan", "football", "fromage", "planète"] if LANG == "fr" else ["cat", "king", "volcano", "football", "cheese", "planet"]):
        if probe in idx:
            sims = Qf @ Qf[idx[probe]]
            top = np.argsort(-sims)[1:9]
            print(probe, "→", ", ".join(f"{words[j]} {sims[j]:.2f}" for j in top))
            full = X @ X[idx[probe]]
            topf = np.argsort(-full)[1:9]
            print("   (300d)", ", ".join(f"{words[j]} {full[j]:.2f}" for j in topf))


if __name__ == "__main__":
    main(sys.argv[1])
