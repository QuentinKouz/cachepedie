# Cachépédie

Jeu de devinette : un article Wikipédia (en français ou en anglais) est caché, il faut retrouver son titre en proposant des mots.

- **Thèmes au choix** : animaux, pays & villes, histoire, sciences, cinéma, musique, sport, cuisine, monuments, mythes, inventions, jeux…
- **Français ou anglais** : bouton EN / FR en haut de la page (articles et proximité propres à chaque langue).
- **Ma sélection** 🎛️ : mélange plusieurs thèmes de ton choix.
- **Autant de parties que tu veux**, pas une seule par jour.
- **Proximité sémantique** : un mot absent du texte s'affiche dans les cases des mots au sens proche (vecteurs fastText français), avec une couleur qui chauffe.
- **Pluriels et féminins acceptés** (cheval → chevaux, lion → lionne, acteur → actrice…).
- **Verbes à l'infinitif** : « être » dévoile est, sont, était, fut, sera… (mini-conjugueur dans `conj.js`).
- **Survol d'une case noire** : nombre de lettres.
- **Coups de pouce payés en points** : chaque mot trouvé rapporte ⭐ 1 point (2 pour 7 lettres et plus) ; dévoiler un mot 3 ⭐, définition 6 ⭐, image floutée 10 ⭐, initiales du titre 15 ⭐, solution 20 ⭐ (gratuite après 50 essais).
- **Thème mystère** 🕶️ : article au hasard, thème jamais affiché (même dans le lien partagé), pour zéro spoil.
- **Rooms de duel** ⚔️ : crée une room, envoie le lien `?duel=CODE`, tout le monde joue le même article. Mode « premier qui trouve gagne » ou délai de grâce (30 s / 1 min / 2 min). Points : 50 + bonus de rapidité (jusqu'à 100) + bonus de podium ; classement cumulé. Les messages passent par un relais MQTT public (marche sur tous les réseaux) ; la room dépend de la page de l'hôte.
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

# version anglaise (data/en/) : LANG_CODE=en
python tools/make_en_catalog.py
LANG_CODE=en python tools/build_articles.py
LANG_CODE=en python tools/build_vectors.py cc.en.200k.vec
```

Pour ajouter des articles ou un thème : éditer `tools/themes_source.json`, supprimer le fichier `data/articles/<thème>.json` concerné, puis relancer les deux scripts (dans cet ordre).

Textes : Wikipédia, licence CC BY-SA 4.0. Vecteurs : fastText (Facebook AI), CC BY-SA 3.0.

Après un changement dans `data/`, incrémenter `DV` dans `lang.js`.
