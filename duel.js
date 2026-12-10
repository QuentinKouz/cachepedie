"use strict";
/* Rooms de duel, relayées par un broker MQTT public (WebSocket sécurisé) : ça passe sur tous
   les réseaux (4G, box, wifi public), sans connexion directe entre appareils.
   L'hôte fait autorité : il garde la liste des joueurs, lance les manches, calcule les scores
   et diffuse l'état à tout le monde. Chaque joueur joue l'article en local. */

const Duel = (() => {
  const MQTT_SRC = "https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js";
  const BROKERS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"];
  const ROOT = "cachepedie/duel/v1/";
  const MODES = {
    stop: { label: "Premier qui trouve gagne", grace: 0 },
    g30: { label: "30 s de grâce après le 1er", grace: 30 },
    g60: { label: "60 s de grâce après le 1er", grace: 60 },
    g120: { label: "2 min de grâce après le 1er", grace: 120 },
  };
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // réglages de la room (choisis par l'hôte) : thèmes (vide = tous) et thème caché
  let cfg = { themes: [], mystery: false, noHints: false };
  try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem("cpd:duelcfg") || "{}") }; } catch { /* */ }
  let isHost = false, code = null, myId = null, myName = "", base = "";
  let players = {};                // id → { name, score, pct, n, solved, ms, gained }
  const gone = {};                 // joueurs déconnectés : on garde leur score s'ils reviennent
  let round = null;                // { no, theme, idx, mode, state: "play" | "grace" | "over", graceEnds, mystery }
  let localStart = 0, tick = null, graceTimer = null, lastSent = 0, sendTimer = null, hostLostTimer = null;
  const usedArticles = new Set();

  // ------------------------------------------------------------ utilitaires
  function loadMqtt() {
    if (window.mqtt) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = MQTT_SRC; s.onload = ok; s.onerror = () => ko(new Error(_("Impossible de charger le module réseau")));
      document.head.append(s);
    });
  }
  const rid = () => Math.random().toString(36).slice(2, 10);
  const newCode = () => Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[(Math.random() * 24) | 0]).join("");
  const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const inviteUrl = () => `${location.origin}${location.pathname}?lang=${LANG}&duel=${code}`;
  function setError(msg) { const e = $("#duel-error"); e.textContent = msg || ""; }
  function getName() {
    const n = ($("#duel-name").value || "").trim().slice(0, 16);
    if (!n) { setError(_("Choisis un pseudo.")); return null; }
    try { localStorage.setItem("cpd:name", JSON.stringify(n)); } catch { /* */ }
    return n;
  }

  /** Connexion au broker n° i (null si échec au bout de 8 s). */
  function connect(i, will) {
    return new Promise((ok) => {
      let c;
      try {
        c = window.mqtt.connect(BROKERS[i], {
          clientId: "cpd_" + myId + "_" + i, keepalive: 20, reconnectPeriod: 2000, connectTimeout: 8000, clean: true, will,
        });
      } catch { ok(null); return; }
      const t = setTimeout(() => { c.end(true); ok(null); }, 8000);
      c.once("connect", () => { clearTimeout(t); ok(c); });
    });
  }
  // l'hôte est connecté à tous les serveurs en même temps ; l'invité garde celui qui répond le premier
  let links = [];
  const pub = (topic, msg, opts = {}) => {
    const payload = msg == null ? "" : JSON.stringify(msg);
    for (const l of links) l.publish(base + topic, payload, { qos: 1, ...opts });
  };

  // ------------------------------------------------------------ réseau
  function sendAll(msg) { pub("all", msg); }
  function sendTo(id, msg) { pub("all", { ...msg, to: id }); }
  function toHost(msg) { if (isHost) handleHost(myId, msg); else pub("host", { ...msg, from: myId }); }
  let stateTimer = null;
  function broadcastState() {
    if (!isHost) return;
    clearTimeout(stateTimer);
    stateTimer = setTimeout(() => { sendAll({ t: "state", players, round, cfg }); render(); }, 150);
  }

  async function create() {
    const name = getName(); if (!name) return;
    setError(_("Création de la room…"));
    try { await loadMqtt(); } catch (e) { setError(e.message); return; }
    myId = rid(); myName = name;
    const c0 = newCode(), b = ROOT + c0 + "/";
    const announce = (l) => l.publish(b + "meta", JSON.stringify({ host: myId, v: 2, at: Date.now() }), { qos: 1, retain: true });
    let entered = false, pending = BROKERS.length;
    links = [];
    BROKERS.forEach(async (_, i) => {
      // si l'hôte disparaît sans prévenir, le broker efface la fiche de la room
      const l = await connect(i, { topic: b + "meta", payload: "", retain: true, qos: 1 });
      pending--;
      if (!l) { if (!pending && !entered) setError(_("Impossible de joindre le serveur de duel. Réessaie dans un instant.")); return; }
      if (entered && !code) { l.end(true); return; } // room quittée entre-temps
      links.push(l);
      l.on("connect", () => { if (code) { announce(l); broadcastState(); } }); // reconnexion
      l.on("message", (tp, buf) => {
        if (tp !== b + "host" || !buf.length) return;
        let m; try { m = JSON.parse(buf.toString()); } catch { return; }
        if (m.from) handleHost(m.from, m);
      });
      l.subscribe(b + "host", { qos: 1 });
      announce(l);
      if (!entered) {
        entered = true;
        code = c0; base = b; isHost = true;
        players = { [myId]: { name, score: 0, pct: 0, n: 0, solved: false, ms: null, gained: 0 } };
        enterRoom();
      }
    });
  }

  let joinTimer = null;
  async function join(c) {
    const name = getName(); if (!name) return;
    c = (c || $("#duel-code").value || "").trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) { setError(_("Le code fait 4 lettres.")); return; }
    for (const l of links) try { l.end(true); } catch { /* */ }
    links = []; clearTimeout(joinTimer);
    setError(_("Chargement…"));
    try { await loadMqtt(); } catch (e) { setError(e.message); return; }
    myId = rid(); myName = name;
    const b = ROOT + c + "/";
    setError(_("Recherche de la room…"));
    let chosen = null, sawMeta = false, failed = 0;
    const tries = [];
    const give = (msg) => { clearTimeout(joinTimer); for (const l of tries) try { l.end(true); } catch { /* */ } tries.length = 0; setError(msg); };
    joinTimer = setTimeout(() => {
      if (chosen) return;
      give(sawMeta ? _("La room existe mais l'hôte ne répond pas (page fermée ou téléphone en veille ?).")
        : _("Room introuvable : vérifie le code. Si l'hôte vient de créer la room, recharge la page des deux côtés et réessaie."));
    }, 12000);
    BROKERS.forEach(async (_, i) => {
      const l = await connect(i, { topic: b + "host", payload: JSON.stringify({ t: "bye", from: myId }), qos: 1 });
      if (!l) { if (++failed === BROKERS.length) give(_("Impossible de joindre le serveur de duel (réseau ?).")); return; }
      if (chosen) { l.end(); return; }
      tries.push(l);
      l.on("message", (tp, buf) => {
        let m = null; try { m = buf.length ? JSON.parse(buf.toString()) : null; } catch { return; }
        if (chosen && chosen !== l) return;
        if (tp === b + "meta") {
          if (!chosen) { if (m) { sawMeta = true; setError(_("Connexion à l'hôte…")); } return; }
          return onMeta(m);
        }
        if (tp !== b + "all" || !m) return;
        if (m.to && m.to !== myId) return;
        if (m.t === "welcome") {
          if (chosen) return;
          chosen = l; clearTimeout(joinTimer);
          for (const o of tries) if (o !== l) try { o.end(); } catch { /* */ }
          tries.length = 0;
          links = [l]; base = b; code = c; isHost = false;
          enterRoom();
          return;
        }
        if (chosen) handleClient(m);
      });
      l.on("connect", () => { if (chosen === l) toHost({ t: "hello", name: myName }); }); // reconnexion après veille
      l.subscribe([b + "all", b + "meta"], { qos: 1 }, () => {
        l.publish(b + "host", JSON.stringify({ t: "hello", name, from: myId }), { qos: 1 });
      });
    });
  }

  /** Invité : la fiche de la room a disparu → l'hôte est parti (ou en veille). On lui laisse 30 s. */
  function onMeta(m) {
    if (m) { if (hostLostTimer) { clearTimeout(hostLostTimer); hostLostTimer = null; window.toast?.(_("L'hôte est de retour")); } return; }
    if (hostLostTimer || !code) return;
    window.toast?.(_("L'hôte s'est déconnecté… on l'attend 30 s"));
    hostLostTimer = setTimeout(() => { hostLostTimer = null; window.toast?.(_("L'hôte a quitté la room")); leave(true); }, 30000);
  }

  function leave(silent) {
    clearInterval(tick); clearTimeout(graceTimer); clearTimeout(hostLostTimer); hostLostTimer = null;
    clearTimeout(joinTimer);
    if (links.length) {
      if (isHost) { sendAll({ t: "closed" }); pub("meta", null, { retain: true }); }
      else pub("host", { t: "bye", from: myId });
      const ls = links; setTimeout(() => ls.forEach((l) => l.end()), 300);
    }
    links = []; players = {}; round = null; code = null; isHost = false; base = "";
    $("#duel-panel").hidden = true;
    document.body.classList.remove("in-duel");
    history.replaceState(null, "", location.pathname + location.hash);
    if (!silent) window.toast?.(_("Tu as quitté la room"));
    if (Game.duel) Game.start();
  }

  // ------------------------------------------------------------ hôte : logique de jeu
  function handleHost(from, m) {
    const p = players[from];
    if (m.t === "hello") {
      const back = players[from] || gone[from];
      players[from] = back || { name: String(m.name).slice(0, 16), score: 0, pct: 0, n: 0, solved: false, ms: null, gained: 0 };
      delete gone[from];
      sendTo(from, { t: "welcome" });
      broadcastState();
      // un joueur qui arrive (ou revient) en pleine manche la rejoint
      if (round && round.state !== "over" && !back) sendTo(from, { t: "start", round });
      return;
    }
    if (m.t === "bye") {
      if (p) { gone[from] = p; delete players[from]; broadcastState(); maybeEndRound(); }
      return;
    }
    if (!p) return;
    if (m.t === "gaveup" && round && round.state !== "over" && !p.solved) {
      p.gaveUp = true; p.pct = 0; broadcastState(); maybeEndRound(); return;
    }
    if (m.t === "progress" && !p.solved && !p.gaveUp) { p.pct = m.pct; p.n = m.n; broadcastState(); }
    if (m.t === "solved" && round && round.state !== "over" && !p.solved) {
      p.solved = true; p.ms = m.ms; p.pct = 100;
      const first = Object.values(players).filter((x) => x.solved).length === 1;
      const grace = MODES[round.mode].grace;
      if (first && grace > 0) {
        round.state = "grace"; round.graceEnds = Date.now() + grace * 1000;
        sendAll({ t: "grace", seconds: grace }); onGrace(grace);
        graceTimer = setTimeout(endRound, grace * 1000);
      }
      broadcastState();
      if (first && grace === 0) endRound(); else maybeEndRound();
    }
  }
  function maybeEndRound() {
    if (!isHost || !round || round.state === "over") return;
    const all = Object.values(players);
    if (all.length && all.every((x) => x.solved || x.gaveUp)) endRound();
  }

  function startRound() {
    if (!isHost) return;
    const themes = Game.themes;
    const keys = cfg.themes.filter((k) => themes[k]).length ? cfg.themes.filter((k) => themes[k]) : Object.keys(themes);
    let theme, idx, tries = 0;
    do {
      theme = keys[(Math.random() * keys.length) | 0];
      idx = (Math.random() * themes[theme].count) | 0;
    } while (usedArticles.has(theme + idx) && ++tries < 50);
    usedArticles.add(theme + idx);
    const mode = $("#duel-mode").value;
    round = { no: (round?.no || 0) + 1, theme, idx, mode, state: "play", graceEnds: 0, mystery: cfg.mystery, noHints: cfg.noHints };
    for (const p of Object.values(players)) Object.assign(p, { pct: 0, n: 0, solved: false, gaveUp: false, ms: null, gained: 0 });
    sendAll({ t: "start", round });
    onStart(round);
    broadcastState();
  }

  function endRound() {
    if (!isHost || !round || round.state === "over") return;
    clearTimeout(graceTimer);
    round.state = "over";
    const solvers = Object.values(players).filter((p) => p.solved).sort((a, b) => a.ms - b.ms);
    for (const p of Object.values(players)) {
      if (p.solved) {
        const rank = solvers.indexOf(p) + 1;
        const speed = Math.max(0, 100 - Math.floor(p.ms / 3000)); // -1 point toutes les 3 s
        p.gained = 50 + speed + (rank === 1 ? 50 : rank === 2 ? 20 : rank === 3 ? 10 : 0);
      } else if (p.gaveUp) {
        p.gained = 0; // abandon : solution vue, pas de points
      } else {
        p.gained = Math.floor((p.pct || 0) / 5); // lot de consolation : jusqu'à 20 points
      }
      p.score += p.gained;
    }
    sendAll({ t: "end", players, round });
    onEnd(players, round);
  }

  // ------------------------------------------------------------ messages reçus (invité)
  function handleClient(m) {
    if (m.t === "state") { players = m.players; round = m.round; if (m.cfg) cfg = m.cfg; render(); }
    if (m.t === "start") onStart(m.round);
    if (m.t === "grace") onGrace(m.seconds);
    if (m.t === "closed") { window.toast?.(_("L'hôte a fermé la room")); leave(true); return; }
    if (m.t === "end") { players = m.players; round = m.round; onEnd(m.players, m.round); }
  }

  // ------------------------------------------------------------ événements communs
  async function onStart(r) {
    round = r;
    $("#dlg-duel-end").open && $("#dlg-duel-end").close();
    await Game.start({ theme: r.theme, idx: r.idx }, { duel: true, mystery: !!r.mystery, noHints: !!r.noHints });
    localStart = performance.now();
    window.toast?.(_("Manche {no} : c'est parti !", { no: r.no }));
    clearInterval(tick); tick = setInterval(renderStatus, 500);
    render();
  }
  function onGrace(seconds) {
    if (round) { round.state = "grace"; round.graceEnds = Date.now() + seconds * 1000; }
    if (!Game.solved) window.toast?.(_("Quelqu'un a trouvé ! Plus que {s} s", { s: seconds }));
    renderStatus();
  }
  function onEnd(ps, r) {
    clearInterval(tick);
    round = r;
    if (Game.duel && !Game.done) Game.giveUp(true);
    render();
    showResults(ps, r);
  }

  // appelés par le jeu
  function onGaveUp() { toHost({ t: "gaveup" }); }
  function onSolved() {
    const ms = Math.round(performance.now() - localStart);
    window.toast?.(_("Trouvé en {t} !", { t: fmt(ms) }));
    toHost({ t: "solved", ms });
  }
  function onProgress(pct, n) {
    if (!code || !round || round.state === "over" || Game.done) return;
    const now = Date.now();
    const send = () => { lastSent = Date.now(); toHost({ t: "progress", pct, n }); };
    clearTimeout(sendTimer);
    if (now - lastSent > 400) send(); else sendTimer = setTimeout(send, 400);
  }

  // ------------------------------------------------------------ interface
  function enterRoom() {
    $("#dlg-duel").close();
    setError("");
    $("#duel-panel").hidden = false;
    document.body.classList.add("in-duel");
    history.replaceState(null, "", `${location.pathname}?lang=${LANG}&duel=${code}`);
    render();
    if (isHost) window.toast?.(_("Room créée : envoie le lien à tes potes !"));
  }

  function render() {
    if (!code) return;
    $("#duel-code-label").textContent = code;
    $("#duel-host").hidden = !isHost;
    $("#duel-wait").hidden = isHost;
    renderThemes();
    const busy = round && round.state !== "over";
    $("#duel-start").disabled = busy;
    $("#duel-start").textContent = round ? _("Manche suivante") : _("Lancer la manche");
    const list = Object.entries(players).sort((a, b) => b[1].score - a[1].score);
    $("#duel-players").innerHTML = list.map(([id, p]) => `
      <li class="${id === myId ? "me" : ""}">
        <span class="pname">${p.solved ? "✅" : p.gaveUp ? "🏳️" : busy ? "⏳" : "👤"} ${esc(p.name)}${id === myId ? ` <i>(${_("toi")})</i>` : ""}</span>
        <span class="pscore">${p.score} pts</span>
        <span class="pbar"><i style="width:${p.pct || 0}%"></i></span>
        <span class="pmeta">${busy || round ? `${p.pct || 0} % · ${_(p.n > 1 || (LANG === "en" && p.n !== 1) ? "{n} essais" : "{n} essai", { n: p.n || 0 })}${p.solved && p.ms != null ? ` · ${fmt(p.ms)}` : ""}` : _("prêt")}</span>
      </li>`).join("");
    renderStatus();
  }
  /** Pastilles de thèmes de la room : l'hôte coche, les invités voient la sélection. */
  function renderThemes() {
    const th = Game.themes, sel = new Set(cfg.themes.filter((k) => th[k]));
    const box = $("#duel-themes");
    box.innerHTML = Object.entries(th).map(([k, t]) =>
      `<button type="button" class="tchip" data-k="${k}" aria-pressed="${sel.has(k)}" ${isHost ? "" : "disabled"}>${t.emoji} ${esc(t.label)}</button>`).join("");
    $("#duel-mystery").checked = !!cfg.mystery;
    $("#duel-mystery").disabled = !isHost;
    $("#duel-nohints").checked = !!cfg.noHints;
    $("#duel-nohints").disabled = !isHost;
    const n = sel.size;
    $("#duel-themes-sum").textContent = (n === 0 ? _("Tous les thèmes") : n === 1 ? `${th[[...sel][0]].emoji} ${th[[...sel][0]].label}` : _("{n} thèmes", { n }))
      + (cfg.mystery ? " · " + _("🕶️ caché") : "") + (cfg.noHints ? " · " + _("🚫 sans indices") : "");
    box.hidden = !isHost && n === 0;
  }
  function setCfg(patch) {
    cfg = { ...cfg, ...patch };
    try { localStorage.setItem("cpd:duelcfg", JSON.stringify(cfg)); } catch { /* */ }
    renderThemes(); broadcastState();
  }

  function renderStatus() {
    const el = $("#duel-status");
    if (!round) { el.textContent = isHost ? _("Choisis un thème et un mode, puis lance la manche.") : _("En attente de l'hôte…"); el.className = "duel-status"; return; }
    if (round.state === "over") { el.textContent = _("Manche {no} terminée.", { no: round.no }); el.className = "duel-status"; return; }
    if (round.state === "grace") {
      const left = Math.max(0, Math.ceil((round.graceEnds - Date.now()) / 1000));
      el.textContent = _("⏱️ Plus que {s} s pour trouver !", { s: left }); el.className = "duel-status hot"; return;
    }
    el.textContent = `${_("Manche {no}", { no: round.no })} · ${_(MODES[round.mode].label)} · ${fmt(performance.now() - localStart)}`;
    el.className = "duel-status";
  }

  function showResults(ps, r) {
    const list = Object.entries(ps).sort((a, b) => b[1].gained - a[1].gained);
    const total = Object.entries(ps).sort((a, b) => b[1].score - a[1].score);
    const a = Game.art;
    $("#duel-end-title").textContent = a.title;
    $("#duel-end-link").href = WIKI + encodeURIComponent((a.wiki || a.title).replace(/ /g, "_"));
    $("#duel-end-round").innerHTML = list.map(([id, p], i) => `
      <tr class="${id === myId ? "me" : ""}"><td>${["🥇", "🥈", "🥉"][i] || i + 1}</td><td>${esc(p.name)}</td>
      <td>${p.solved ? fmt(p.ms) : p.gaveUp ? _("abandon") : `${p.pct || 0} %`}</td><td class="num">+${p.gained}</td></tr>`).join("");
    $("#duel-end-total").innerHTML = total.map(([id, p], i) => `
      <tr class="${id === myId ? "me" : ""}"><td>${i + 1}</td><td>${esc(p.name)}</td><td class="num">${p.score} ${_("pts")}</td></tr>`).join("");
    $("#duel-end-next").hidden = !isHost;
    $("#duel-end-wait").hidden = isHost;
    $("#dlg-duel-end").showModal();
  }

  function openDialog(prefillCode) {
    try { const n = JSON.parse(localStorage.getItem("cpd:name") || "null"); if (n) $("#duel-name").value = n; } catch { /* */ }
    if (prefillCode) $("#duel-code").value = prefillCode;
    setError("");
    loadMqtt().catch(() => {}); // on précharge la lib pendant que le joueur tape son pseudo
    $("#dlg-duel").showModal();
    $(prefillCode ? "#duel-join" : "#duel-name").focus();
  }

  function bind() {
    $("#btn-duel").addEventListener("click", () => (code ? $("#duel-panel").scrollIntoView({ behavior: "smooth" }) : openDialog()));
    $("#duel-create").addEventListener("click", create);
    $("#duel-join").addEventListener("click", () => join());
    $("#duel-code").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); join(); } });
    $("#duel-start").addEventListener("click", startRound);
    $("#duel-end-next").addEventListener("click", () => { $("#dlg-duel-end").close(); startRound(); });
    $("#duel-leave").addEventListener("click", () => { if (confirm(_("Quitter la room ?"))) leave(); });
    $("#duel-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(inviteUrl()); window.toast?.(_("Lien d'invitation copié !")); }
      catch { prompt(_("Copie ce lien :"), inviteUrl()); }
    });
    $("#duel-themes").addEventListener("click", (e) => {
      const b = e.target.closest(".tchip"); if (!b || !isHost) return;
      if (round && round.state !== "over") { window.toast?.(_("Les thèmes changeront à la prochaine manche")); }
      const set = new Set(cfg.themes); set.has(b.dataset.k) ? set.delete(b.dataset.k) : set.add(b.dataset.k);
      setCfg({ themes: [...set] });
    });
    $("#duel-themes-all").addEventListener("click", () => isHost && setCfg({ themes: [] }));
    $("#duel-mystery").addEventListener("change", (e) => isHost && setCfg({ mystery: e.target.checked }));
    $("#duel-nohints").addEventListener("change", (e) => isHost && setCfg({ noHints: e.target.checked }));
    $("#duel-mode").innerHTML = Object.entries(MODES).map(([k, m]) => `<option value="${k}">${_(m.label)}</option>`).join("");
    $("#duel-mode").value = "g30";
    window.addEventListener("pagehide", () => { if (code && links.length) { if (isHost) pub("meta", null, { retain: true }); else pub("host", { t: "bye", from: myId }); } });
    window.addEventListener("beforeunload", (e) => { if (code && round && round.state !== "over") { e.preventDefault(); e.returnValue = ""; } });
  }

  return {
    bind,
    onSolved, onProgress, onGaveUp,
    onThemeChange: () => render(),
    inRoom: () => !!code,
    busy: () => !!(code && round && round.state !== "over"),
    /** Lien ?duel=CODE : ouvre directement la fenêtre pour rejoindre. */
    checkUrl() {
      const c = new URLSearchParams(location.search).get("duel");
      if (!c || code) return false;
      openDialog(c.toUpperCase());
      return true;
    },
  };
})();
window.Duel = Duel;
document.addEventListener("DOMContentLoaded", () => Duel.bind());
