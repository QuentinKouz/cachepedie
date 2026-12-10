"use strict";
/* Cachépédie : retrouve l'article Wikipédia caché.
   Tout est calculé localement dans le navigateur : aucune requête pendant la partie. */

// ---------------------------------------------------------------- réglages
const NEAR_MIN = 0.33;     // similarité minimale pour afficher un mot proche dans une case
const SHOW_HEAT_MIN = 0.2;  // en dessous, la jauge de chaleur reste vide
// Points : chaque mot trouvé rapporte 1 ⭐ (2 s'il fait 7 lettres ou plus) ; les aides coûtent des points.
const COST = { word: 3, desc: 6, image: 10, letter: 15, solution: 20 };
const FREE_SOLUTION_AFTER = 50;
const MAX_SENTENCE_WORDS = 6;  // mots max dévoilés par la 1re phrase (indice « définition ») // la solution devient gratuite après ce nombre d'essais
const wordPoints = (w) => (w.length >= 7 ? 2 : 1);
const STOP = new Set((LANG === "en"
  ? "the a an of in on at to for and or by with from as it its this that these those s t d ll re ve m " +
    "he she they we you i his her him them our your my me us who whom whose which what where when while " +
    "than then so but not no nor if into onto over under between about after before also all any each both other another such"
  : "le la les l un une des de du d et ou à au aux en dans par pour sur avec sans sous " +
    "qui que qu quoi dont où ce cet cette ces c se s sa son ses il elle ils elles on " +
    "ne n pas plus y lui leur leurs eux nous vous je j tu me m te t mais donc car ni " +
    "comme si entre vers chez lors très aussi ainsi tout tous toute toutes même mêmes autre autres"
).split(" "));

// ---------------------------------------------------------------- utilitaires
const $ = (s) => document.querySelector(s);
const fold = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/œ/g, "oe").replace(/æ/g, "ae");

// Nombres écrits en lettres ↔ chiffres (« deux » ↔ « 2 »). « un/une » restent des articles affichés.
const NUM_WORDS = LANG === "en" ? {
  zero: 0, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, hundreds: 100, thousand: 1000, thousands: 1000, million: 1000000, millions: 1000000, billion: 1000000000, billions: 1000000000,
} : {
  zero: 0, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20,
  trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100, mille: 1000,
  million: 1000000, millions: 1000000, milliard: 1000000000, milliards: 1000000000,
};
const NUM_SPACE = /[\s  ]/g;
/** Chiffres romains de 1 à 39 (I, V, X) : « XIX », « XIXe », « IV », « xx ». Évite « vie », « mi », « dix »… */
const ROMAN_RE = /^(X{0,3})(IX|IV|V?I{0,3})$/;
function romanValue(tok) {
  const m = tok.match(/^([IVXivx]+)(e|er|ère|ème|ᵉ)?$/);
  if (!m) return null;
  const base = m[1], up = base.toUpperCase();
  if (m[2] && base !== up) return null;           // « vie » n'est pas VI + e
  if (!up || !ROMAN_RE.test(up)) return null;
  if (up.length === 1 && !(base === up && (up === "V" || up === "X"))) return null; // « i », « v », « x » seuls : trop ambigus
  const v = { I: 1, V: 5, X: 10 };
  let n = 0;
  for (let i = 0; i < up.length; i++) n += v[up[i]] < (v[up[i + 1]] || 0) ? -v[up[i]] : v[up[i]];
  return n;
}
/** Proximité (0 à 1, comparable aux similarités de mots) entre deux nombres : 1950 ↔ 1960 chauffe, 1950 ↔ 1250 non. */
function numSim(a, b) {
  const d = Math.abs(a - b);
  if (a >= 1000 && a <= 2100 && b >= 1000 && b <= 2100) { // années : écart absolu
    for (const [lim, s] of [[2, 0.85], [5, 0.78], [10, 0.7], [20, 0.6], [50, 0.5], [100, 0.42], [200, 0.36]]) if (d <= lim) return s;
    return 0;
  }
  const r = d / Math.max(Math.abs(a), Math.abs(b), 1);
  for (const [lim, s] of [[0.02, 0.85], [0.05, 0.75], [0.1, 0.65], [0.25, 0.55], [0.5, 0.45], [0.75, 0.36]]) if (r <= lim) return s;
  return 0;
}
/** Clé d'un nombre (« 16 500 », « 16500 », « seize », « XIXe ») ou null. */
function numberKey(word) {
  const rv = romanValue(word);
  if (rv) return "#" + rv;
  const f = fold(word);
  if (/^\d[\d\s  ,]*$/.test(f) && !/,$/.test(f)) return "#" + f.replace(NUM_SPACE, "").replace(/,/g, "").replace(/^0+(?=\d)/, "");
  if (f in NUM_WORDS) return "#" + NUM_WORDS[f];
  return null;
}

/** Clé « famille de mots » : regroupe singulier/pluriel et masculin/féminin courants. */
const EN_IRREGULAR = { men: "man", women: "woman", children: "child", people: "person", feet: "foot", teeth: "tooth",
  mice: "mouse", geese: "goose", wolves: "wolf", leaves: "leaf", lives: "life", knives: "knife", halves: "half", thieves: "thief",
  series: "series", species: "species", news: "news", media: "media" };
/** Anglais : regroupe singulier/pluriel (cities → city, boxes → box, cats → cat). */
function familyKeyEn(word) {
  const nk = numberKey(word);
  if (nk) return nk;
  const w = fold(word);
  if (w in EN_IRREGULAR) return EN_IRREGULAR[w];
  if (w.length <= 3) return w;
  if (/[^aeiou]ies$/.test(w)) return w.slice(0, -3) + "y";
  if (/(ss|sh|ch|x|z)es$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}
function familyKey(word) {
  if (LANG === "en") return familyKeyEn(word);
  const nk = numberKey(word);
  if (nk) return nk;
  let w = fold(word);
  if (w.length <= 3) return w;
  if (w.endsWith("eaux")) return w.slice(0, -1);              // chapeaux → chapeau
  if (w.endsWith("aux") && w.length > 4) return w.slice(0, -3) + "al"; // chevaux → cheval
  if (w.endsWith("ails")) return w.slice(0, -1);
  if (w.endsWith("s") || w.endsWith("x")) w = w.slice(0, -1);   // chats → chat, jeux → jeu
  if (w.length > 3) {
    if (w.endsWith("euse")) return w.slice(0, -4) + "eur";      // danseuse → danseur
    if (w.endsWith("rice")) return w.slice(0, -4) + "eur";      // actrice → acteur
    if (w.endsWith("ere")) return w.slice(0, -3) + "er";        // première → premier
    if (w.endsWith("ive")) return w.slice(0, -3) + "if";        // sportive → sportif
    if (/(nn|ll|tt)e$/.test(w)) return w.slice(0, -2);          // lionne → lion
    if (w.endsWith("e")) return w.slice(0, -1);                 // grande → grand
  }
  return w;
}

// « 16 500 », « 30 000 » restent un seul nombre (espace, insécable ou fine insécable entre groupes de 3 chiffres)
const NUM_RE_SRC = LANG === "en" ? String.raw`\d{1,3}(?:,\d{3})+(?!\d)` : String.raw`\d{1,3}(?:[   ]\d{3})+(?!\d)`;
const tokenRe = new RegExp(`${NUM_RE_SRC}|\\p{L}+|\\d+|[^\\p{L}\\d]+`, "gu");
const guessRe = new RegExp(`${NUM_RE_SRC}|\\p{L}+|\\d+`, "gu");
const isNum = (t) => /^\d/.test(t);
const isWord = (t) => /^[\p{L}\d]/u.test(t);
// données de jeu séparées par langue (les numéros d'articles ne sont pas les mêmes) ; réglages communs à part
const GLOBAL_KEYS = new Set(["mode", "seenHelp", "name", "duelcfg", "lang"]);
const skey = (k) => "cpd:" + (LANG === "en" && !GLOBAL_KEYS.has(k) ? "en:" : "") + k;
const store = {
  get(k, d) { try { const v = localStorage.getItem(skey(k)); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(skey(k), JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800);
}
// Échelle froid → chaud : bleu glacial, violet, jaune, orange, rouge (jamais de vert, réservé aux mots trouvés)
const HEAT_STOPS = [
  [0.15, [96, 165, 250]],   // bleu
  [0.30, [129, 140, 248]],  // indigo
  [0.40, [192, 132, 252]],  // violet
  [0.50, [250, 204, 21]],   // jaune
  [0.60, [251, 146, 60]],   // orange
  [0.70, [248, 82, 82]],    // rouge
  [0.80, [255, 40, 70]],    // rouge vif
];
function heatColor(sim) {
  if (sim <= HEAT_STOPS[0][0]) return `rgb(${HEAT_STOPS[0][1]})`;
  for (let i = 1; i < HEAT_STOPS.length; i++) {
    const [s1, c1] = HEAT_STOPS[i], [s0, c0] = HEAT_STOPS[i - 1];
    if (sim <= s1) {
      const t = (sim - s0) / (s1 - s0);
      return `rgb(${c0.map((v, k) => Math.round(v + (c1[k] - v) * t)).join(",")})`;
    }
  }
  return `rgb(${HEAT_STOPS[HEAT_STOPS.length - 1][1]})`;
}
function heatEmoji(sim) {
  sim = Math.round(sim * 100) / 100; // cohérent avec le pourcentage affiché
  if (sim >= 0.7) return "🌋";
  if (sim >= 0.6) return "🔥";
  if (sim >= 0.5) return "🌡️";
  if (sim >= 0.4) return "😐";
  if (sim >= 0.3) return "🥶";
  return "🧊";
}
const heatPct = (sim) => Math.max(0, Math.round(sim * 100));

// ---------------------------------------------------------------- vecteurs
const Vec = {
  ready: false, dim: 0, data: null, index: new Map(), folded: new Map(),
  async load() {
    try {
      const meta = await (await fetch(DATA + "vectors.json?v=" + DV)).json();
      const [vocabTxt, buf] = await Promise.all([
        fetch(DATA + "vocab.txt?v=" + DV).then((r) => r.text()),
        fetch(DATA + "vectors.bin?v=" + DV).then((r) => r.arrayBuffer()),
      ]);
      this.dim = meta.dim;
      this.data = new Int8Array(buf);
      const words = vocabTxt.split(/\r?\n/);
      for (let i = 0; i < words.length; i++) {
        this.index.set(words[i], i);
        const f = fold(words[i]);
        if (!this.folded.has(f)) this.folded.set(f, i);
      }
      this.ready = true;
      $("#vec-status").textContent = "";
      Game.onVectorsReady();
    } catch (e) {
      console.error(e);
      $("#vec-status").textContent = _(" · proximité indisponible");
    }
  },
  /** Renvoie un Float32Array normalisé ou null. */
  get(word) {
    if (!this.ready) return null;
    const lw = word.toLowerCase();
    let i = this.index.get(lw);
    if (i === undefined) i = this.folded.get(fold(lw));
    if (i === undefined && (LANG === "en" ? /s$/ : /[sx]$/).test(lw)) i = this.index.get(lw.slice(0, -1)) ?? this.folded.get(fold(lw.slice(0, -1)));
    if (i === undefined) return null;
    const v = new Float32Array(this.dim);
    let n = 0;
    for (let k = 0, o = i * this.dim; k < this.dim; k++) { const x = this.data[o + k]; v[k] = x; n += x * x; }
    n = Math.sqrt(n) || 1;
    for (let k = 0; k < this.dim; k++) v[k] /= n;
    return v;
  },
};
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

// ---------------------------------------------------------------- jeu
const Game = {
  themes: {}, cache: {}, themeKey: "tout", art: null, artId: "",
  groups: new Map(),   // familyKey → { key, sample, tokens:[el], found, best:{word,sim}, vec, inTitle }
  typed: [], typedPos: 0, draft: "",
  guesses: [], hintsUsed: 0, hintSet: new Set(), done: false, solved: false, sortByHeat: false,

  async init() {
    translateStatic();
    $("#btn-lang").hidden = !EN_READY;
    $("#btn-lang").textContent = LANG === "en" ? "FR" : "EN";
    $("#btn-lang").title = LANG === "en" ? "Passer en français" : "Switch to English";
    $("#btn-lang").addEventListener("click", () => {
      if (window.Duel?.inRoom() && !confirm(_("Changer de langue te fait quitter la room. Continuer ?"))) return;
      try { localStorage.setItem("cpd:lang", JSON.stringify(LANG === "en" ? "fr" : "en")); } catch { /* */ }
      location.href = location.pathname + "?lang=" + (LANG === "en" ? "fr" : "en");
    });
    this.themes = await (await fetch(DATA + "themes.json?v=" + DV)).json();
    this.renderChips();
    this.bindUI();
    Vec.load();
    const fromHash = this.parseHash();
    if (fromHash) { this.themeKey = fromHash.mystery ? "mystere" : fromHash.theme; await this.start(fromHash); }
    else {
      this.themeKey = store.get("theme", "tout");
      if (!this.isAll() && !this.themes[this.themeKey]) this.themeKey = "tout";
      const saved = store.get("current", null);
      if (saved && this.inSelection(saved.theme) && this.themes[saved.theme]) await this.start(saved);
      else await this.start();
    }
    if (window.Duel?.checkUrl()) return; // lien d'invitation à une room de duel
    if (!store.get("seenHelp", false)) { $("#dlg-help").showModal(); store.set("seenHelp", true); }
  },

  renderChips() {
    const total = Object.values(this.themes).reduce((s, t) => s + t.count, 0);
    const sel = this.customList();
    const customCount = (sel.length ? sel : Object.keys(this.themes)).reduce((n, k) => n + (this.themes[k]?.count || 0), 0);
    const list = [["tout", { label: _("Tous les thèmes"), emoji: "🎲", count: total }],
      ["mystere", { label: _("Thème mystère"), emoji: "🕶️", count: total }],
      ["custom", { label: _("Ma sélection"), emoji: "🎛️", count: customCount }], ...Object.entries(this.themes)];
    $("#theme-chips").innerHTML = list.map(([k, t]) =>
      `<button class="chip${k === "mystere" ? " mystery" : ""}" data-theme="${k}" title="${k === "mystere" ? _("Article au hasard, thème caché : zéro spoil") : k === "custom" ? _("Choisis plusieurs thèmes à mélanger") : ""}" aria-pressed="false">${t.emoji} ${t.label}<span class="n">${t.count}</span></button>`).join("");
  },
  updateChips() {
    document.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.theme === this.themeKey)));
  },

  async loadTheme(k) {
    if (!this.cache[k]) this.cache[k] = await (await fetch(`${DATA}articles/${k}.json?v=${DV}`)).json();
    return this.cache[k];
  },

  /** « Tous » et « Mystère » piochent dans tous les thèmes ; le mystère cache juste le thème. */
  isAll(k = this.themeKey) { return k === "tout" || k === "mystere" || k === "custom"; },
  get mystery() { return this.themeKey === "mystere" || (this.themeKey === "custom" && !!store.get("customHide", false)); },
  /** Thèmes cochés dans « Ma sélection » (vide = tous). */
  customList() { return (store.get("custom", []) || []).filter((k) => this.themes[k]); },
  /** Un article de ce thème peut-il sortir avec le choix de thème actuel ? */
  inSelection(theme) {
    if (this.themeKey === "custom") { const l = this.customList(); return !l.length || l.includes(theme); }
    return this.isAll() || theme === this.themeKey;
  },
  openCustom() {
    const sel = new Set(this.customList());
    const box = $("#custom-themes");
    box.innerHTML = Object.entries(this.themes).map(([k, t]) =>
      `<button type="button" class="tchip" data-k="${k}" aria-pressed="${sel.has(k)}">${t.emoji} ${escapeHtml(t.label)}</button>`).join("");
    $("#custom-hide").checked = !!store.get("customHide", false);
    $("#dlg-custom").showModal();
  },
  // lien d'un article en mode mystère : le thème n'apparaît pas en clair dans l'URL
  mysteryCode(id) { return "m" + btoa(unescape(encodeURIComponent(id))).replace(/=+$/, "").split("").reverse().join(""); },
  hashFor() { return this.mystery ? this.mysteryCode(this.artId) : this.artId; },

  parseHash() {
    const mm = location.hash.match(/^#m([A-Za-z0-9+/]+)$/);
    if (mm) {
      try {
        const id = decodeURIComponent(escape(atob(mm[1].split("").reverse().join(""))));
        const [, t, i] = id.match(/^([a-z]+)-(\d+)$/) || [];
        if (t && this.themes[t]) return { theme: t, idx: +i, mystery: true };
      } catch { /* lien abîmé */ }
      return null;
    }
    const m = location.hash.match(/^#([a-z]+)-(\d+)$/);
    if (!m || !this.themes[m[1]]) return null;
    return { theme: m[1], idx: +m[2] };
  },

  async pickRandom() {
    const keys = this.themeKey === "custom" && this.customList().length ? this.customList()
      : this.isAll() ? Object.keys(this.themes) : [this.themeKey];
    const played = new Set(store.get("played", []));
    const pool = [];
    for (const k of keys) for (let i = 0; i < this.themes[k].count; i++) pool.push({ theme: k, idx: i });
    let fresh = pool.filter((p) => !played.has(`${p.theme}-${p.idx}`) && `${p.theme}-${p.idx}` !== this.artId);
    if (!fresh.length) { // tout a été joué : on recommence le cycle pour ces thèmes
      const keep = [...played].filter((id) => !keys.includes(id.split("-")[0]));
      store.set("played", keep);
      fresh = pool.filter((p) => `${p.theme}-${p.idx}` !== this.artId);
    }
    return fresh[(Math.random() * fresh.length) | 0];
  },

  async start(pick, opts = {}) {
    this.duel = !!opts.duel; // manche de duel : pas de sauvegarde ni de reprise
    this.noHints = this.duel && !!opts.noHints; // option de la room : coups de pouce désactivés
    pick = pick || await this.pickRandom();
    const arts = await this.loadTheme(pick.theme);
    const idx = Math.min(pick.idx, arts.length - 1);
    this.art = arts[idx];
    this.artTheme = pick.theme;
    this.artId = `${pick.theme}-${idx}`;
    if (!this.duel) history.replaceState(null, "", location.pathname + location.search + "#" + this.hashFor());
    this.updateChips();
    const hide = this.duel ? !!opts.mystery : this.mystery;
    this.hideTheme = hide;
    const th = `${this.themes[pick.theme].emoji} ${this.themes[pick.theme].label}`;
    $("#theme-pill").textContent = (this.duel ? "⚔️ " : "") + (hide ? "🕶️ " + _("Thème mystère") : th);
    this.build();
    // reprise d'une partie en cours
    const saved = this.duel ? null : store.get("game:" + this.artId, null);
    if (saved && pick.guesses === undefined) {
      this.restoring = true;
      for (const g of saved.guesses) this.guess(g, true);
      for (const h of saved.hints || []) this.useHint(h, true);
      for (const k of saved.revealed || []) this.giveWord(this.groups.get(k), true);
      if (saved.gaveUp) this.giveUp(true);
      this.restoring = false;
      this.typed = [...saved.guesses]; this.typedPos = this.typed.length;
      this.renderHistory();
      this.updateProgress();
    }
    if (!this.duel) store.set("current", { theme: pick.theme, idx });
    if (!this.done) $("#guess-input").focus({ preventScroll: true });
  },

  build() {
    this.groups = new Map(); this.guesses = []; this.hintsUsed = 0; this.hintSet = new Set();
    this.typed = []; this.typedPos = 0; this.draft = "";
    this.earned = 0; this.spent = 0;
    this.done = false; this.solved = false; this.givenWords = [];
    $("#sheet").classList.remove("solved");
    $("#hint-out").innerHTML = ""; $("#feedback").textContent = "";
    document.querySelectorAll(".hint").forEach((b) => (b.disabled = false));
    $("#btn-solution").disabled = false;

    const render = (text, container, inTitle) => {
      for (const tok of text.match(tokenRe) || []) {
        if (!isWord(tok)) { container.append(tok); continue; }
        const key = familyKey(tok);
        const span = document.createElement("span");
        span.className = "w";
        if (STOP.has(tok.toLowerCase())) { span.textContent = tok; container.append(span); continue; }
        span.classList.add("hidden");
        const nDigits = isNum(tok) ? tok.replace(NUM_SPACE, "").length : 0;
        span.dataset.len = nDigits ? `${nDigits} chiffre${nDigits > 1 ? "s" : ""}`
          : tok.length + (tok.length > 1 ? " lettres" : " lettre");
        span.style.minWidth = (tok.length * 0.56 + 0.25).toFixed(2) + "em";
        span._word = tok;
        let g = this.groups.get(key);
        if (!g) { g = { key, sample: tok, tokens: [], found: false, best: null, vec: undefined, inTitle: false, count: 0 }; this.groups.set(key, g); }
        if (inTitle) g.inTitle = true; else g.count++;
        g.tokens.push(span);
        container.append(span);
      }
    };

    const title = $("#title"); title.innerHTML = "";
    render(this.art.title, title, true);
    const body = $("#body"); body.innerHTML = "";
    for (const p of this.art.paras) {
      const el = document.createElement(p.h ? (p.h <= 1 ? "h4" : "h5") : "p");
      render(p.t, el, false);
      body.append(el);
    }
    this.titleGroups = [...this.groups.values()].filter((g) => g.inTitle);
    this.renderHistory();
    this.updateProgress();
    this.prepareVectors();
  },

  prepareVectors() {
    if (!Vec.ready) return;
    for (const g of this.groups.values()) {
      if (g.vec !== undefined) continue;
      g.vec = g.key[0] === "#" ? null : Vec.get(g.sample);
    }
  },
  onVectorsReady() {
    this.prepareVectors();
    // recalcule les proximités des essais faits avant le chargement
    for (const h of this.guesses) if (!h.hits) this.applyNear(h.word, h);
    this.renderHistory();
  },

  /** Nombre (chiffres, lettres ou romain) absent du texte : on chauffe les nombres proches (1960 → 1950). */
  applyNumberNear(key, word, entry) {
    const val = +key.slice(1);
    let best = 0;
    for (const g of this.groups.values()) {
      if (g.found || g.key[0] !== "#") continue;
      const s = numSim(val, +g.key.slice(1));
      if (s > best) best = s;
      if (s >= NEAR_MIN && (!g.best || s > g.best.sim)) {
        g.best = { word, sim: s };
        for (const el of g.tokens) this.paintNear(el, g.best);
      }
    }
    entry.heat = best > 0 ? best : null;
  },
  applyNear(word, entry, key) {
    if (key && key[0] === "#") { this.applyNumberNear(key, word, entry); return true; }
    const v = Vec.get(word);
    if (!v) { entry.heat = null; return false; }
    let best = 0;
    for (const g of this.groups.values()) {
      if (g.found || !g.vec) continue;
      const s = dot(v, g.vec);
      if (s > best) best = s;
      if (s >= NEAR_MIN && (!g.best || s > g.best.sim)) {
        g.best = { word, sim: s };
        for (const el of g.tokens) this.paintNear(el, g.best);
      }
    }
    entry.heat = best;
    return true;
  },
  paintNear(el, best) {
    let n = el.firstChild;
    if (!n) { n = document.createElement("span"); n.className = "near"; el.append(n); }
    n.textContent = best.word;
    n.style.color = heatColor(best.sim);
  },

  reveal(key, guessWord, silent) {
    const g = this.groups.get(key);
    if (!g || g.found) return 0;
    g.found = true;
    if (guessWord) this.earned += wordPoints(g.sample); // mot trouvé par le joueur (pas par une aide)
    for (const el of g.tokens) {
      el.className = "w found" + (silent ? "" : " flash");
      el.textContent = el._word;
      el.removeAttribute("style");
      el.removeAttribute("data-len");
      if (!silent) setTimeout(() => el.classList.remove("flash"), 1200);
    }
    return g.tokens.length;
  },

  guess(raw, silent) {
    if (this.done && !silent) return;
    const words = (raw.match(guessRe) || []);
    if (!words.length) return;
    for (const word of words) {
      const lw = word.toLowerCase();
      if (STOP.has(lw)) { if (!silent) this.feedback(_("« {w} » est déjà affiché partout.", { w: word }), "bad"); continue; }
      const key = familyKey(word);
      const dup = this.guesses.find((h) => (h.key ?? familyKey(h.word)) === key);
      if (dup) { if (!silent) { this.feedback(_("Déjà essayé : « {w} ».", { w: dup.word }), "bad"); this.highlight(dup); } continue; }
      const g = this.groups.get(key);
      const entry = { word: lw, key, isNum: key[0] === "#", hits: 0, heat: null, n: this.guesses.length + 1 };
      if (g && !g.found) entry.hits = this.reveal(key, lw, silent);
      else if (g && g.found) entry.hits = g.tokens.length;
      // verbe à l'infinitif : dévoile aussi toutes ses formes conjuguées (être → est, sont, était, fut…)
      const conj = this.conjugatedForms(lw);
      if (conj) {
        for (const cg of this.groups.values()) {
          if (cg.found || cg === g) continue;
          if (cg.tokens.some((el) => conj.has(fold(el._word)))) entry.hits += this.reveal(cg.key, lw, silent);
        }
      }
      const known = this.applyNear(entry.isNum ? word : lw, entry, key);
      if (!entry.hits && !known && Vec.ready && !numberKey(word)) {
        if (!silent) this.feedback(_("« {w} » : mot inconnu.", { w: word }), "bad");
        continue;
      }
      this.guesses.push(entry);
      if (!silent) {
        if (entry.hits) this.feedback(_(entry.hits > 1 ? "« {w} » : {n} occurrences trouvées !" : "« {w} » : {n} occurrence trouvée !", { w: word, n: entry.hits }), "good");
        else this.feedback(_(entry.heat >= 0.45 ? "« {w} » n'est pas dans le texte, mais tu chauffes 🔥." : "« {w} » n'est pas dans le texte.", { w: word }));
        const first = document.querySelector(".w.flash");
        if (entry.hits && first) this.scrollTo(first);
      }
    }
    if (!silent) { this.renderHistory(); this.updateProgress(); this.save(); }
    this.checkWin(silent);
  },

  /** Formes conjuguées si `word` est un verbe à l'infinitif connu, sinon null.
      Garde-fou : au moins 4 formes générées doivent exister dans le vocabulaire (évite rocher → roche). */
  conjugatedForms(word) {
    if (LANG === "en") return window.CONJ_EN ? CONJ_EN.forms(word) : null;
    const forms = CONJ.forms(word, fold);
    if (!forms) return null;
    if (["être", "avoir", "aller", "faire", "dire", "voir"].includes(word)) return forms;
    if (!Vec.ready) return null;
    let n = 0;
    for (const f of forms) if (f !== fold(word) && Vec.folded.has(f) && ++n >= 4) return forms;
    return null;
  },

  feedback(msg, cls = "") { const f = $("#feedback"); f.textContent = msg; f.className = "feedback " + cls; },

  scrollTo(el) {
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight - 100) el.scrollIntoView({ behavior: "smooth", block: "center" });
  },

  highlight(entry) {
    const li = $(`#history li[data-n="${entry.n}"]`);
    if (li) { li.classList.remove("hl"); void li.offsetWidth; li.classList.add("hl"); li.scrollIntoView({ block: "nearest" }); }
  },

  /** Clic sur un essai : parcourt ses occurrences (ou les cases où il est affiché). */
  cycleOccurrences(entry) {
    const key = familyKey(entry.word);
    let els = this.groups.get(key)?.tokens || [];
    if (!els.length || !this.groups.get(key).found) {
      els = [...this.groups.values()].filter((g) => !g.found && g.best?.word === entry.word).flatMap((g) => g.tokens);
    }
    if (!els.length) { toast(_("Aucune case ne l'affiche en ce moment")); return; }
    entry.cursor = ((entry.cursor ?? -1) + 1) % els.length;
    const el = els[entry.cursor];
    document.querySelectorAll(".w.focus").forEach((e) => e.classList.remove("focus"));
    el.classList.add("focus");
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => el.classList.remove("focus"), 1300);
  },

  renderHistory() {
    const ol = $("#history");
    $("#guess-count").textContent = this.guesses.length;
    if (!this.guesses.length) { ol.innerHTML = `<li class="empty">${_("Tape un mot pour commencer.")}</li>`; return; }
    const list = [...this.guesses];
    if (this.sortByHeat) list.sort((a, b) => (b.hits ? 2 : b.heat ?? -1) - (a.hits ? 2 : a.heat ?? -1));
    else list.reverse();
    ol.innerHTML = list.map((h) => {
      let res;
      if (h.hits) res = `<span class="hits">× ${h.hits}</span>`;
      else if (h.heat == null) res = (h.isNum ?? !!numberKey(h.word)) ? `<span class="muted">${_("absent")}</span>` : `<span class="muted">…</span>`;
      else {
        const w = Math.max(0.04, Math.min(1, (h.heat - SHOW_HEAT_MIN) / (0.8 - SHOW_HEAT_MIN)));
        const col = heatColor(h.heat);
        res = `<span class="emo" aria-hidden="true">${heatEmoji(h.heat)}</span>`
          + `<span class="heat" title="${_("Proximité avec le mot le plus proche du texte")}"><i style="width:${(w * 100).toFixed(0)}%;background:${col}"></i></span>`
          + `<span class="pct">${heatPct(h.heat)} %</span>`;
      }
      return `<li data-n="${h.n}"><span class="num">${h.n}</span><span class="word">${h.word}</span><span class="res">${res}</span></li>`;
    }).join("");
  },

  updateProgress() {
    const all = [...this.groups.values()];
    const total = all.reduce((s, g) => s + g.count, 0);
    const found = all.filter((g) => g.found).reduce((s, g) => s + g.count, 0);
    const pct = total ? Math.round((found / total) * 100) : 0;
    $("#progress-bar").style.width = (this.done ? 100 : pct) + "%";
    $("#progress").textContent = this.done ? (this.solved ? _("Trouvé !") : _("Solution affichée"))
      : _("{pct} % du texte dévoilé", { pct });
    this.pct = pct;
    if (this.duel && !this.restoring) window.Duel?.onProgress(pct, this.guesses.length);
    this.updateHints();
  },

  get points() { return this.earned - this.spent; },
  /** Prix d'une aide ; la solution devient gratuite après FREE_SOLUTION_AFTER essais. */
  costOf(kind) {
    if (kind === "solution" && (this.duel || this.guesses.length >= FREE_SOLUTION_AFTER)) return 0;
    return COST[kind];
  },
  canAfford(kind) { return this.points >= this.costOf(kind); },

  updateHints() {
    const pts = this.points;
    const gained = this._lastPts !== undefined && pts > this._lastPts;
    this._lastPts = pts;
    $("#hint-count").innerHTML = `<span class="points${gained ? " bump" : ""}" title="${_("1 ⭐ par mot trouvé, 2 ⭐ pour un mot de 7 lettres ou plus")}">⭐ ${_(pts > 1 || (LANG === "en" && pts !== 1) ? "{n} points" : "{n} point", { n: pts })}</span>`;
    document.querySelectorAll(".hint").forEach((b) => {
      const kind = b.dataset.hint;
      const desc = b.querySelector("span");
      if (!b.dataset.desc) b.dataset.desc = desc.textContent;
      const cost = this.costOf(kind);
      const used = kind !== "word" && this.hintSet.has(kind);
      const off = !!this.noHints; // room sans indices
      const none = off || (kind === "image" && !this.art?.image); // pas d'image : l'aide n'est pas proposée
      const locked = !this.done && !used && !none && pts < cost;
      b.classList.toggle("locked", locked);
      b.disabled = this.done || used || locked || none;
      desc.className = locked ? "lock" : "";
      desc.textContent = off ? _("désactivé dans cette room") : none ? _("pas d'image pour cet article") : used ? _("utilisé") : locked ? _("{cost} ⭐ · il t'en manque {n}", { cost, n: cost - pts }) : `${b.dataset.desc} · ${cost} ⭐`;
    });
    const sol = $("#btn-solution");
    const cost = this.costOf("solution");
    const locked = !this.done && pts < cost;
    const free = FREE_SOLUTION_AFTER - this.guesses.length;
    sol.classList.toggle("locked", locked);
    sol.disabled = this.done || locked;
    sol.textContent = this.duel ? _("🏳️ Abandonner la manche (0 point)") : !locked
      ? _("Voir la solution") + (cost ? ` · ${cost} ⭐` : "")
      : _(free > 1 ? "🔒 Solution : {cost} ⭐ (ou gratuite dans {n} essais)" : "🔒 Solution : {cost} ⭐ (ou gratuite dans {n} essai)", { cost, n: free });
  },

  checkWin(silent) {
    if (this.done) return;
    if (this.titleGroups.length && this.titleGroups.every((g) => g.found)) {
      this.solved = true;
      this.finish(silent);
    }
  },

  finish(silent) {
    this.done = true;
    for (const g of this.groups.values()) if (!g.found) {
      for (const el of g.tokens) { el.className = "w revealed-end"; el.textContent = el._word; el.removeAttribute("style"); }
    }
    $("#sheet").classList.add("solved");
    document.querySelectorAll(".hint").forEach((b) => (b.disabled = true));
    $("#btn-solution").disabled = true;
    this.updateProgress();
    if (!silent && this.duel) {
      if (this.solved) { confetti(); window.Duel?.onSolved(); } else window.Duel?.onGaveUp();
      return;
    }
    if (!silent) {
      if (this.solved) {
        const stats = store.get("stats", { won: 0, total: 0 });
        stats.won++; stats.total++; store.set("stats", stats);
      }
      const played = store.get("played", []);
      if (!played.includes(this.artId)) { played.push(this.artId); store.set("played", played); }
      this.save();
      this.showEnd();
    }
  },

  showEnd() {
    const a = this.art;
    $("#win-eyebrow").textContent = this.solved ? _("Trouvé !") : _("La réponse était");
    $("#win-title").textContent = a.title;
    $("#win-desc").textContent = a.desc || "";
    $("#win-img").innerHTML = a.image ? `<img src="${a.image}" alt="">` : "";
    const n = this.guesses.length;
    const h = this.hintsUsed;
    $("#win-stats").textContent = this.solved
      ? _(n > 1 ? "En {n} essais" : "En {n} essai", { n }) + (h ? _(h > 1 ? " et {h} coups de pouce." : " et {h} coup de pouce.", { h }) : _(", sans aide."))
      : _(n > 1 ? "Après {n} essais. La prochaine sera la bonne !" : "Après {n} essai. La prochaine sera la bonne !", { n });
    $("#win-link").href = WIKI + encodeURIComponent((a.wiki || a.title).replace(/ /g, "_"));
    $("#dlg-win").showModal();
    if (this.solved) confetti();
  },

  giveUp(silent) {
    if (this.done) return;
    this.gaveUp = true;
    if (!silent) {
      const stats = store.get("stats", { won: 0, total: 0 }); stats.total++; store.set("stats", stats);
    }
    this.finish(silent);
  },

  useHint(kind, silent) {
    if (this.done && !silent) return;
    if (!silent && this.noHints) { toast(_("Les coups de pouce sont désactivés dans cette room")); return; }
    if (!silent && !this.canAfford(kind)) return; // pas assez de points
    if (kind === "image" && !this.art.image) { toast(_("Pas d'image pour cet article : rien n'est dépensé")); return; }
    const out = $("#hint-out");
    const add = (html) => { const p = document.createElement("p"); p.innerHTML = html; out.append(p); };
    const a = this.art;
    if (kind === "word") {
      // un mot caché hors titre, de préférence fréquent et assez long
      const open = [...this.groups.values()].filter((g) => !g.found && !g.inTitle && g.count > 0 && g.key[0] !== "#");
      let cands = open.filter((g) => g.sample.length >= 6);
      if (!cands.length) cands = open.filter((g) => g.sample.length > 3);
      if (!cands.length) { toast(_("Plus aucun mot à dévoiler hors titre")); return; }
      // le mot le plus proche du sujet (vecteur moyen du titre) est le plus parlant ; sinon, fréquent et long
      let g;
      const tv = this.titleVector();
      const sem = tv ? open.filter((x) => x.vec && x.sample.length > 3) : [];
      if (sem.length) {
        sem.sort((x, y) => dot(tv, y.vec) - dot(tv, x.vec));
        g = shuffle(sem.slice(0, 3))[0];
      } else {
        cands.sort((x, y) => (y.count * 2 + y.sample.length / 3) - (x.count * 2 + x.sample.length / 3));
        g = shuffle(cands.slice(0, 12))[0];
      }
      this.giveWord(g, false);
      this.scrollTo(g.tokens[0]);
      this.feedback(_("Coup de pouce : « {w} » dévoilé.", { w: g.sample.toLowerCase() }), "good");
      this.updateProgress(); this.save();
      return;
    } else {
      if (this.hintSet.has(kind)) return;
      this.hintSet.add(kind);
      this.spent += COST[kind];
      document.querySelector(`.hint[data-hint="${kind}"]`).disabled = true;
      if (kind === "desc") {
        // la définition reste telle quelle ; si elle n'apprend presque rien (générique ou déjà dans le texte), on la complète
        const weak = this.descIsWeak();
        add(`<b>${_("Définition :")}</b> ` + (a.desc ? escapeHtml(a.desc) : `<i>${_("aucune description disponible")}</i>`));
        if (weak) {
          // description fabriquée à partir de la 1ʳᵉ phrase du texte (titre masqué), sans rien dévoiler dans la grille
          const auto = this.autoDefinition();
          if (auto) add(`<b>${_("En clair :")}</b> ${escapeHtml(auto)}`);
          else {
            const n = this.revealFirstSentence(silent);
            add(`<i class="muted">${_("Définition peu parlante : le début du texte est dévoilé")}${n ? ` (${_(n > 1 ? "{n} mots" : "{n} mot", { n })})` : ""}.</i>`);
          }
        }
      }
      if (kind === "letter") {
        const initials = this.titleGroups.map((g) => `<b>${escapeHtml(g.sample[0].toUpperCase())}</b>… (${g.sample.length})`).join(" · ");
        add(`<b>${_("Titre :")}</b> ${initials}`);
      }
      if (kind === "image") {
        if (a.image) add(`<img class="blurred" src="${a.image}" alt="${_("Image de l'article")}" title="${_("Clique pour déflouter")}">`);
        else add(`<i>${_("Pas d'image pour cet article.")}</i>`);
      }
    }
    this.hintsUsed++;
    if (!silent) { this.updateProgress(); this.save(); this.renderHistory(); }
  },

  /** Courte définition fabriquée : le cœur de la 1ʳᵉ phrase (« X est une série de jeux vidéo… » → « Une série de jeux vidéo… »), titre masqué. */
  autoDefinition() {
    const para = this.art.paras.find((p) => !p.h && p.t && p.t.length > 40);
    if (!para) return "";
    const clean = para.t.replace(/\([^()]*\)/g, " ").replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    // phrases (on ne coupe pas sur « J.-C. », « St. »… : il faut une majuscule derrière et 45 caractères au moins)
    const sentences = []; let from = 0, r;
    const m = /[.!?](?=\s+[A-ZÀ-ÖØ-Þ«"“])/g;
    while ((r = m.exec(clean))) { if (r.index - from >= 45) { sentences.push(clean.slice(from, r.index)); from = r.index + 1; } }
    sentences.push(clean.slice(from));
    const titleKeys = new Set(this.titleGroups.map((g) => g.key));
    const mask = (words) => words.map((w) => {
      const core = w.match(/\p{L}+/u);
      return core && titleKeys.has(familyKey(core[0])) ? w.replace(core[0], "▮".repeat(Math.min(core[0].length, 6))) : w;
    }).join(" ").replace(/[,;:]+$/, "");
    const finish = (txt) => { txt = txt.replace(/[.,;:\s]+$/, ""); return txt.charAt(0).toUpperCase() + txt.slice(1) + "…"; };
    const descWords = new Set(((this.art.desc || "").match(/\p{L}{4,}/gu) || []).map((w) => familyKey(w)));
    const novelty = (words) => {
      const ws = words.join(" ").match(/\p{L}{4,}/gu) || [];
      return ws.length ? ws.filter((w) => !descWords.has(familyKey(w))).length / ws.length : 0;
    };
    // 1) le cœur de la 1ʳᵉ phrase : ce qui suit « est / désigne / fut… »
    let t = sentences[0].trim();
    const d = t.match(LANG === "en"
      ? /\b(?:is|was|are|were|refers to|denotes|stands for|can refer to)\s+(.+)$/i
      : /\b(?:est|était|sont|étaient|fut|désigne|désignent|désignait|se définit comme|constitue)\s+(.+)$/i);
    if (d) t = d[1];
    let words = t.split(" ");
    const cut = words.findIndex((w, i) => i >= 4 && (/[,;:]$/.test(w) || (LANG === "en" ? /^(who|which|that|whose|where|when)$/i : /^(qui|que|dont|où|laquelle|lequel)$/i).test(w)));
    if (cut > 0) words = words.slice(0, cut + (/[,;:]$/.test(words[cut]) ? 1 : 0));
    words = words.slice(0, 14);
    if (words.length >= 3 && novelty(words) >= 0.5) return finish(mask(words));
    // 2) trop proche de la description Wikipédia : on prend ce que la phrase raconte ensuite, puis la phrase suivante
    const rest = t.split(" ").slice(words.length).join(" ").replace(/^[,;:\s]+/, "").split(" ").slice(0, 14);
    if (rest.length >= 4 && novelty(rest) >= 0.5) return finish(mask(rest));
    const next = (sentences[1] || "").trim().split(" ").slice(0, 14);
    if (next.length >= 4) return finish(mask(next));
    return words.length >= 3 ? finish(mask(words)) : "";
  },

  /** Description Wikipédia peu utile : absente, très courte, ou faite de mots que le texte montre déjà. */
  descIsWeak() {
    const d = this.art.desc;
    if (!d) return true;
    const words = (d.match(/[\p{L}\d]+/gu) || []).filter((w) => /\d/.test(w) || (w.length > 3 && !STOP.has(w.toLowerCase())));
    if (words.length < 2) return true;
    // un mot de la description déjà trouvé, ou très présent dans le texte, n'apprend rien de neuf (les nombres, si)
    const known = words.filter((w) => {
      if (/\d/.test(w)) return false;
      const g = this.groups.get(familyKey(w));
      return g && !g.inTitle && (g.found || g.count >= 3);
    }).length;
    return known / words.length >= 2 / 3;
  },

  /** Vecteur moyen des mots du titre (le « sujet »), null si les vecteurs ne sont pas prêts. */
  titleVector() {
    const vs = this.titleGroups.map((g) => g.vec).filter(Boolean);
    if (!vs.length) return null;
    const m = new Float32Array(vs[0].length);
    for (const v of vs) for (let i = 0; i < m.length; i++) m[i] += v[i];
    let n = 0; for (const x of m) n += x * x;
    n = Math.sqrt(n) || 1;
    for (let i = 0; i < m.length; i++) m[i] /= n;
    return m;
  },

  /** Dévoile la 1ʳᵉ phrase du texte (sauf les mots du titre) ; renvoie le nombre de mots révélés. */
  revealFirstSentence(silent) {
    const p = $("#body").querySelector("p");
    if (!p) return 0;
    const text = p.textContent;
    const m = /[.!?](?=\s+[A-ZÀ-ÖØ-Þ«"“])/g;
    let end = text.length, r;
    while ((r = m.exec(text))) { if (r.index >= 45) { end = r.index + 1; break; } }
    let pos = 0, count = 0;
    for (const node of p.childNodes) {
      const len = node.textContent.length;
      if (pos >= end) break;
      pos += len;
      if (!node._word) continue;
      if (count >= MAX_SENTENCE_WORDS) break; // plafond : on ne dévoile que le début de la phrase
      const g = [...this.groups.values()].find((x) => x.tokens.includes(node));
      if (!g || g.found || g.inTitle) continue;
      count += this.reveal(g.key, null, !!silent) ? 1 : 0;
      g.tokens.forEach((el) => el.classList.add("given"));
    }
    return count;
  },

  giveWord(g, silent) {
    if (!g) return;
    this.reveal(g.key, null, silent);
    g.tokens.forEach((el) => el.classList.add("given"));
    this.givenWords.push(g.key);
    this.spent += COST.word;
    this.hintsUsed++;
  },

  save() {
    if (this.restoring || this.duel) return;
    const hints = [...this.hintSet];
    store.set("game:" + this.artId, {
      guesses: this.guesses.map((g) => g.word),
      hints,
      revealed: this.givenWords,
      gaveUp: !!(this.done && !this.solved),
    });
  },

  bindUI() {
    $("#guess-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("#guess-input");
      const v = inp.value.trim();
      inp.value = "";
      if (v) {
        if (this.typed[this.typed.length - 1] !== v) this.typed.push(v);
        this.typedPos = this.typed.length;
        this.guess(v);
      }
    });
    // ↑ / ↓ : parcourir les mots déjà tapés, comme dans un terminal
    $("#guess-input").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      if (!this.typed.length) return;
      e.preventDefault();
      const inp = e.currentTarget;
      if (this.typedPos === this.typed.length) this.draft = inp.value;
      this.typedPos = Math.max(0, Math.min(this.typed.length, this.typedPos + (e.key === "ArrowUp" ? -1 : 1)));
      inp.value = this.typedPos === this.typed.length ? (this.draft || "") : this.typed[this.typedPos];
      const end = inp.value.length;
      requestAnimationFrame(() => inp.setSelectionRange(end, end));
    });
    $("#theme-chips").addEventListener("click", (e) => {
      const c = e.target.closest(".chip"); if (!c) return;
      if (window.Duel?.inRoom()) { toast(_("En duel, les thèmes se choisissent dans le panneau de la room")); return; }
      if (c.dataset.theme === "custom") { this.openCustom(); return; }
      this.themeKey = c.dataset.theme; store.set("theme", this.themeKey);
      this.updateChips();
      window.Duel?.onThemeChange();
      if (!window.Duel?.inRoom()) this.start();
    });
    // « Ma sélection » : plusieurs thèmes mélangés
    $("#custom-themes").addEventListener("click", (e) => {
      const b = e.target.closest(".tchip"); if (b) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    });
    const setAll = (v) => document.querySelectorAll("#custom-themes .tchip").forEach((b) => b.setAttribute("aria-pressed", String(v)));
    $("#custom-all").addEventListener("click", () => setAll(true));
    $("#custom-none").addEventListener("click", () => setAll(false));
    $("#custom-go").addEventListener("click", () => {
      const keys = [...document.querySelectorAll("#custom-themes .tchip[aria-pressed='true']")].map((b) => b.dataset.k);
      store.set("custom", keys.length === Object.keys(this.themes).length ? [] : keys);
      store.set("customHide", $("#custom-hide").checked);
      this.themeKey = "custom"; store.set("theme", "custom");
      $("#dlg-custom").close();
      this.renderChips(); this.updateChips();
      this.start();
    });
    $("#history").addEventListener("click", (e) => {
      const li = e.target.closest("li[data-n]"); if (!li) return;
      const h = this.guesses.find((x) => x.n === +li.dataset.n);
      if (h) this.cycleOccurrences(h);
    });
    $("#btn-sort").addEventListener("click", () => {
      this.sortByHeat = !this.sortByHeat;
      $("#btn-sort").textContent = _("Trier :") + " " + (this.sortByHeat ? _("proximité") : _("récents"));
      this.renderHistory();
    });
    document.querySelectorAll(".hint").forEach((b) => b.addEventListener("click", () => this.useHint(b.dataset.hint)));
    $("#hint-out").addEventListener("click", (e) => { if (e.target.matches("img.blurred")) e.target.classList.remove("blurred"); });
    $("#btn-solution").addEventListener("click", () => {
      if (!this.canAfford("solution")) return;
      const msg = this.duel ? _("Abandonner la manche ? Tu verras la solution et tu marqueras 0 point.") : _("Afficher la solution ? La partie sera terminée.");
      if (confirm(msg)) { this.spent += this.costOf("solution"); this.giveUp(); }
    });
    $("#btn-new").addEventListener("click", () => {
      if (window.Duel?.inRoom()) { toast(_("En duel, c'est l'hôte qui lance les manches")); return; }
      this.start();
    });
    $("#win-next").addEventListener("click", () => { $("#dlg-win").close(); this.start(); });
    $("#btn-share").addEventListener("click", async () => {
      const url = location.origin + location.pathname + "?lang=" + LANG + "#" + this.hashFor();
      const text = _("Trouve cet article caché sur Cachépédie ({t}) : {u}", { t: this.mystery ? _("thème mystère") : this.themes[this.artTheme].label, u: url });
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text, url });
        else { await navigator.clipboard.writeText(url); toast(_("Lien copié, envoie-le à tes potes !")); }
      } catch { prompt(_("Copie ce lien :"), url); }
    });
    $("#btn-help").addEventListener("click", () => $("#dlg-help").showModal());
    $("#btn-theme").addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme
        || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next; store.set("mode", next);
    });
    window.addEventListener("hashchange", () => {
      const p = this.parseHash();
      if (p && `${p.theme}-${p.idx}` !== this.artId) { this.themeKey = p.mystery ? "mystere" : p.theme; this.start(p); }
    });
  },
};

function confetti() {
  const box = document.createElement("div"); box.className = "confetti";
  const colors = ["#e0603a", "#f0a35e", "#5a7bd8", "#2f8f5b", "#f3c94b"];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("i");
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
    c.style.animationDelay = Math.random() * 0.5 + "s";
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.append(c);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4500);
}

function escapeHtml(s) { return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

(function initMode() { const m = store.get("mode", null); if (m) document.documentElement.dataset.theme = m; })();
Game.init();
