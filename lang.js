"use strict";
/* Langue du jeu : « fr » (défaut) ou « en ». Choisie avec ?lang=… (mémorisée), sinon la dernière choisie, sinon celle du navigateur.
   Le français sert de clé : _("texte français") renvoie la traduction anglaise quand la langue est « en ». */

const EN_READY = true; // data/en/ publié
const LANG = (() => {
  if (!EN_READY) return "fr";
  const p = new URLSearchParams(location.search).get("lang");
  if (p === "en" || p === "fr") { try { localStorage.setItem("cpd:lang", JSON.stringify(p)); } catch { /* */ } return p; }
  try { const s = JSON.parse(localStorage.getItem("cpd:lang") || "null"); if (s === "en" || s === "fr") return s; } catch { /* */ }
  return /^en/i.test(navigator.language || "") ? "en" : "fr";
})();
const DATA = LANG === "en" ? "data/en/" : "data/";
const DV = 5; // version des données : à incrémenter quand data/ change (cache navigateur / GitHub Pages)
const WIKI = LANG === "en" ? "https://en.wikipedia.org/wiki/" : "https://fr.wikipedia.org/wiki/";
document.documentElement.lang = LANG;

const EN = {
  // ----- jeu
  " · proximité indisponible": " · closeness unavailable",
  "Changer de langue te fait quitter la room. Continuer ?": "Changing language will make you leave the room. Continue?",
  "Tous les thèmes": "All themes",
  "Thème mystère": "Mystery theme",
  "Ma sélection": "My selection",
  "Article au hasard, thème caché : zéro spoil": "Random article, hidden theme: zero spoilers",
  "Choisis plusieurs thèmes à mélanger": "Pick several themes to mix",
  "« {w} » est déjà affiché partout.": "“{w}” is already shown everywhere.",
  "Déjà essayé : « {w} ».": "Already tried: “{w}”.",
  "« {w} » : mot inconnu.": "“{w}”: unknown word.",
  "« {w} » : {n} occurrences trouvées !": "“{w}”: {n} occurrences found!",
  "« {w} » : {n} occurrence trouvée !": "“{w}”: {n} occurrence found!",
  "« {w} » n'est pas dans le texte, mais tu chauffes 🔥.": "“{w}” isn't in the text, but you're getting warm 🔥.",
  "« {w} » n'est pas dans le texte.": "“{w}” isn't in the text.",
  "Aucune case ne l'affiche en ce moment": "No box shows it right now",
  "Tape un mot pour commencer.": "Type a word to start.",
  "absent": "absent",
  "Proximité avec le mot le plus proche du texte": "Closeness to the nearest word in the text",
  "Trouvé !": "Found!",
  "Solution affichée": "Solution shown",
  "{pct} % du texte dévoilé": "{pct}% of the text revealed",
  "1 ⭐ par mot trouvé, 2 ⭐ pour un mot de 7 lettres ou plus": "1 ⭐ per word found, 2 ⭐ for a word of 7 letters or more",
  "{n} points": "{n} points", "{n} point": "{n} point",
  "désactivé dans cette room": "disabled in this room",
  "pas d'image pour cet article": "no image for this article",
  "utilisé": "used",
  "{cost} ⭐ · il t'en manque {n}": "{cost} ⭐ · {n} short",
  "🏳️ Abandonner la manche (0 point)": "🏳️ Give up the round (0 points)",
  "Voir la solution": "Show the solution",
  "🔒 Solution : {cost} ⭐ (ou gratuite dans {n} essais)": "🔒 Solution: {cost} ⭐ (or free in {n} guesses)",
  "🔒 Solution : {cost} ⭐ (ou gratuite dans {n} essai)": "🔒 Solution: {cost} ⭐ (or free in {n} guess)",
  "La réponse était": "The answer was",
  "En {n} essais": "In {n} guesses", "En {n} essai": "In {n} guess",
  " et {h} coups de pouce.": " and {h} hints.", " et {h} coup de pouce.": " and {h} hint.",
  ", sans aide.": ", no help.",
  "Après {n} essais. La prochaine sera la bonne !": "After {n} guesses. You'll get the next one!",
  "Après {n} essai. La prochaine sera la bonne !": "After {n} guess. You'll get the next one!",
  "Les coups de pouce sont désactivés dans cette room": "Hints are disabled in this room",
  "Pas d'image pour cet article : rien n'est dépensé": "No image for this article: nothing was spent",
  "Plus aucun mot à dévoiler hors titre": "No more words to reveal outside the title",
  "Coup de pouce : « {w} » dévoilé.": "Hint: “{w}” revealed.",
  "Définition :": "Definition:",
  "aucune description disponible": "no description available",
  "En clair :": "In plain words:",
  "Définition peu parlante : le début du texte est dévoilé": "Vague definition: the start of the text is revealed",
  "{n} mots": "{n} words", "{n} mot": "{n} word",
  "Titre :": "Title:",
  "Image de l'article": "Article image",
  "Clique pour déflouter": "Click to unblur",
  "Pas d'image pour cet article.": "No image for this article.",
  "En duel, les thèmes se choisissent dans le panneau de la room": "In a duel, themes are chosen in the room panel",
  "Trier :": "Sort:",
  "Trier : récents": "Sort: recent",
  "proximité": "closeness",
  "récents": "recent",
  "Abandonner la manche ? Tu verras la solution et tu marqueras 0 point.": "Give up this round? You'll see the solution and score 0 points.",
  "Afficher la solution ? La partie sera terminée.": "Show the solution? The game will end.",
  "En duel, c'est l'hôte qui lance les manches": "In a duel, the host starts the rounds",
  "Trouve cet article caché sur Cachépédie ({t}) : {u}": "Find this hidden article on Cachépédie ({t}): {u}",
  "thème mystère": "mystery theme",
  "Lien copié, envoie-le à tes potes !": "Link copied, send it to your friends!",
  "Copie ce lien :": "Copy this link:",
  // ----- duel
  "Impossible de charger le module réseau": "Couldn't load the network module",
  "Choisis un pseudo.": "Pick a nickname.",
  "Création de la room…": "Creating the room…",
  "Impossible de joindre le serveur de duel. Réessaie dans un instant.": "Couldn't reach the duel server. Try again in a moment.",
  "Le code fait 4 lettres.": "The code has 4 letters.",
  "Chargement…": "Loading…",
  "Recherche de la room…": "Looking for the room…",
  "La room existe mais l'hôte ne répond pas (page fermée ou téléphone en veille ?).": "The room exists but the host isn't answering (page closed or phone asleep?).",
  "Room introuvable : vérifie le code. Si l'hôte vient de créer la room, recharge la page des deux côtés et réessaie.": "Room not found: check the code. If the host just created it, reload the page on both sides and try again.",
  "Impossible de joindre le serveur de duel (réseau ?).": "Couldn't reach the duel server (network?).",
  "Connexion à l'hôte…": "Connecting to the host…",
  "L'hôte est de retour": "The host is back",
  "L'hôte s'est déconnecté… on l'attend 30 s": "The host disconnected… waiting 30 s",
  "L'hôte a quitté la room": "The host left the room",
  "Tu as quitté la room": "You left the room",
  "L'hôte a fermé la room": "The host closed the room",
  "Manche {no} : c'est parti !": "Round {no}: go!",
  "Quelqu'un a trouvé ! Plus que {s} s": "Someone found it! {s} s left",
  "Trouvé en {t} !": "Found in {t}!",
  "Room créée : envoie le lien à tes potes !": "Room created: send the link to your friends!",
  "Manche suivante": "Next round",
  "Lancer la manche": "Start the round",
  "toi": "you",
  "prêt": "ready",
  "{n} thèmes": "{n} themes",
  "{n} essais": "{n} guesses", "{n} essai": "{n} guess",
  "🕶️ caché": "🕶️ hidden",
  "🚫 sans indices": "🚫 no hints",
  "Choisis un thème et un mode, puis lance la manche.": "Pick themes and a mode, then start the round.",
  "En attente de l'hôte…": "Waiting for the host…",
  "Manche {no} terminée.": "Round {no} over.",
  "⏱️ Plus que {s} s pour trouver !": "⏱️ Only {s} s left to find it!",
  "Manche {no}": "Round {no}",
  "abandon": "gave up",
  "pts": "pts",
  "Quitter la room ?": "Leave the room?",
  "Lien d'invitation copié !": "Invitation link copied!",
  "Les thèmes changeront à la prochaine manche": "Themes will change next round",
  "Premier qui trouve gagne": "First to find wins",
  "30 s de grâce après le 1er": "30 s grace after the 1st",
  "60 s de grâce après le 1er": "60 s grace after the 1st",
  "2 min de grâce après le 1er": "2 min grace after the 1st",
  // ----- page
  "L'encyclopédie à trous": "The encyclopedia with holes",
  "⚔️ Duel": "⚔️ Duel",
  "Titre à trouver": "Title to find",
  "⚔️ Room": "⚔️ Room",
  "Copier le lien": "Copy link",
  "Thèmes :": "Themes:",
  "Tous": "All",
  "🕶️ Cacher le thème pendant la manche": "🕶️ Hide the theme during the round",
  "🚫 Sans coups de pouce (indices désactivés)": "🚫 No hints (hints disabled)",
  "L'hôte choisit les thèmes et lance les manches.": "The host picks the themes and starts the rounds.",
  "Quitter la room": "Leave room",
  "Essayer": "Try",
  "Essais": "Guesses",
  "Coups de pouce": "Hints",
  "Dévoiler un mot": "Reveal a word",
  "un mot lié au sujet": "a word related to the subject",
  "Définition courte": "Short definition",
  "la description Wikipédia": "the Wikipedia description",
  "Image": "Image",
  "l'illustration de l'article": "the article's picture",
  "Initiales du titre": "Title initials",
  "la 1ʳᵉ lettre de chaque mot": "the first letter of each word",
  "Nouvel article": "New article",
  "Défier un ami": "Challenge a friend",
  "Textes issus de": "Texts from",
  "Wikipédia": "Wikipedia",
  "(CC BY-SA) · proximité calculée avec les vecteurs": "(CC BY-SA) · closeness computed with",
  "fastText": "fastText vectors",
  "🎛️ Ma sélection de thèmes": "🎛️ My theme selection",
  "Coche les thèmes dans lesquels piocher (aucun coché = tous).": "Tick the themes to draw from (none ticked = all).",
  "Tout cocher": "Tick all", "Tout décocher": "Untick all",
  "🕶️ Cacher le thème pendant la partie": "🕶️ Hide the theme during the game",
  "Jouer": "Play",
  "Annuler": "Cancel",
  "Comment jouer": "How to play",
  "C'est parti": "Let's go",
  "Lire l'article": "Read the article",
  "Article suivant": "Next article",
  "Revoir le texte": "Review the text",
  "⚔️ Duel entre potes": "⚔️ Duel with friends",
  "Tout le monde joue le même article en même temps. Le premier qui trouve gagne la manche (ou laisse quelques secondes aux autres) : plus tu es rapide, plus tu marques.": "Everyone plays the same article at the same time. The first to find it wins the round (or leaves a few seconds to the others): the faster you are, the more you score.",
  "Ton pseudo": "Your nickname",
  "Créer une room": "Create a room",
  "Rejoindre": "Join",
  "Score : trouvé = 50 pts + jusqu'à 100 pts de rapidité (−1 toutes les 3 s), bonus +50 / +20 / +10 aux trois premiers. Pas trouvé = jusqu'à 20 pts selon ta progression.": "Score: found = 50 pts + up to 100 pts for speed (−1 every 3 s), bonus +50 / +20 / +10 for the top three. Not found = up to 20 pts depending on your progress.",
  "Fin de la manche": "Round over",
  "Cette manche": "This round",
  "Classement général": "Overall ranking",
  "En attente de l'hôte pour la manche suivante…": "Waiting for the host to start the next round…",
  // ----- attributs
  "Jouer contre tes potes": "Play against your friends",
  "Règles": "Rules",
  "Mode clair / sombre": "Light / dark mode",
  "Changer de mode": "Switch mode",
  "Thèmes": "Themes",
  "Mode de fin de manche": "Round end mode",
  "Propose un mot…": "Try a word…",
  "Mot à proposer": "Word to try",
  "ex. Camille": "e.g. Sam",
  "Code de la room": "Room code",
  "Retrouve l'article Wikipédia caché, mot après mot. Choisis ton thème, joue autant de fois que tu veux.": "Find the hidden Wikipedia article, word by word. Pick your theme and play as many times as you like.",
};
const HELP_EN = `
    <li>A Wikipedia article is hidden: find its <b>title</b>.</li>
    <li>Guess words: every occurrence you find is revealed in the text. <b>Plurals</b> count too (city → cities), and a <b>verb in its base form</b> reveals all its forms (be → is, are, was, were…).</li>
    <li>If your word isn't in the text, it shows up in the boxes of words with <b>a close meaning</b>. The warmer the colour, the warmer you are.</li>
    <li>Hover a black box to see its number of letters.</li>
    <li>Next to each guess, the 🧊 → 🌋 gauge and the percentage show how close it is to the nearest word in the text.</li>
    <li>Digits and numbers written in words are recognised, and so are Roman numerals (XIX = 19): a nearby number heats up too (1960 for 1950).</li>
    <li>Each word you find earns <b>⭐ 1 point</b> (2 if it has 7 letters or more). Spend them on hints: a related word (3 ⭐), the definition (6 ⭐, completed by a summary of the text when it is too vague), the image (10 ⭐, if the article has one), the title initials (15 ⭐), the solution (20 ⭐, or free after 50 guesses).</li>
    <li>🕶️ <b>Mystery theme</b>: a random article without the theme being shown, for zero spoilers. <b>My selection</b> lets you mix several themes.</li>
    <li>⚔️ <b>Duel</b>: create a room, send the link, and the fastest wins the round.</li>
    <li>Play as many games as you like, and send the article to your friends with “Challenge a friend”.</li>`;

/** Traduit une phrase (clé = français) ; {x} sont remplacés par vars.x. */
function _(fr, vars) {
  let r = LANG === "en" && Object.prototype.hasOwnProperty.call(EN, fr) ? EN[fr] : fr;
  if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return r;
}

/** Traduit le HTML statique (nœuds texte et attributs) : appelé une fois au démarrage. */
function translateStatic() {
  if (LANG !== "en") return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const raw = n.nodeValue, t = raw.replace(/\s+/g, " ").trim();
    if (t && Object.prototype.hasOwnProperty.call(EN, t)) n.nodeValue = raw.replace(raw.trim(), EN[t]);
  }
  for (const el of document.querySelectorAll("[placeholder],[title],[aria-label]")) {
    for (const a of ["placeholder", "title", "aria-label"]) {
      const v = el.getAttribute(a);
      if (v && Object.prototype.hasOwnProperty.call(EN, v)) el.setAttribute(a, EN[v]);
    }
  }
  const wiki = document.querySelector('.foot a[href="https://fr.wikipedia.org"]');
  if (wiki) wiki.href = "https://en.wikipedia.org";
  const help = document.querySelector("#dlg-help ul");
  if (help) help.innerHTML = HELP_EN;
  const meta = document.querySelector('meta[name="description"]');
  if (meta && EN[meta.content]) meta.content = EN[meta.content];
}
