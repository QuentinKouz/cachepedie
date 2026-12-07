# Cachépédie

Jeu de devinette : un article Wikipédia (en français) est caché, il faut retrouver son titre en proposant des mots.

- **Thèmes au choix** : animaux, pays & villes, histoire, sciences, cinéma, musique, sport, cuisine, monuments, mythes, inventions, jeux…
- **Autant de parties que tu veux**, pas une seule par jour.
- **Proximité sémantique** : un mot absent du texte s'affiche dans les cases des mots au sens proche (vecteurs fastText français), avec une couleur qui chauffe.
- **Pluriels et féminins acceptés** (cheval → chevaux, lion → lionne, acteur → actrice…).
- **Verbes à l'infinitif** : « être » dévoile est, sont, était, fut, sera… (mini-conjugueur dans `conj.js`).
- **Survol d'une case noire** : nombre de lettres.
- **Coups de pouce** : dévoiler un mot, définition courte, initiales du titre, image floutée, et la solution en dernier recours.
- **Défier un ami** : le lien contient l'article (`#theme-numéro`), ton pote joue le même.

Tout tourne dans le navigateur : aucune requête pendant la partie, les essais sont instantanés.

## Lancer en local

```
python -m http.server 8000
```
puis ouvrir http://localhost:8000

## Régénérer les données

```
python tools/build_articles.py                 # articles listés dans tools/themes_source.json
python tools/build_vectors.py cc.fr.200k.vec   # vecteurs (200 000 premières lignes de cc.fr.300.vec.gz)
```

Pour ajouter des articles ou un thème : éditer `tools/themes_source.json`, supprimer le fichier `data/articles/<thème>.json` concerné, puis relancer les deux scripts (dans cet ordre).

Textes : Wikipédia, licence CC BY-SA 4.0. Vecteurs : fastText (Facebook AI), CC BY-SA 3.0.
