"use strict";
/* Rooms de duel en pair-à-pair (PeerJS / WebRTC, sans serveur à nous).
   L'hôte fait autorité : il garde la liste des joueurs, lance les manches, calcule les scores
   et relaie l'état à tout le monde. Chaque joueur joue l'article en local. */

const Duel = (() => {
  const PREFIX = "cachepedie-duel-";
  const PEER_SRC = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  // plusieurs serveurs STUN + relais TURN : indispensable quand les joueurs sont sur des réseaux différents (4G, box…)
  const PEER_OPTS = {
    debug: 0,
    config: {
      iceServers: [
        { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
        { urls: ["turn:eu-0.turn.peerjs.com:3478", "turn:us-0.turn.peerjs.com:3478"], username: "peerjs", credential: "peerjsp" },
      ],
      sdpSemantics: "unified-plan",
    },
  };
  const JOIN_TIMEOUT = 15000;
  const MODES = {
    stop: { label: "Premier qui trouve gagne", grace: 0 },
    g30: { label: "30 s de grâce après le 1er", grace: 30 },
    g60: { label: "60 s de grâce après le 1er", grace: 60 },
    g120: { label: "2 min de grâce après le 1er", grace: 120 },
  };
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  let peer = null, isHost = false, code = null, myId = null, myName = "";
  const conns = new Map();         // hôte : id → connexion
  let hostConn = null;             // invité : connexion vers l'hôte
  let players = {};                // id → { name, score, pct, n, solved, ms, gained }
  let round = null;                // { no, theme, idx, mode, state: "play" | "grace" | "over", graceEnds }
  let localStart = 0, tick = null, graceTimer = null, lastSent = 0, sendTimer = null;
  const usedArticles = new Set();

  // ------------------------------------------------------------ utilitaires
  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = PEER_SRC; s.onload = ok; s.onerror = () => ko(new Error("Impossible de charger PeerJS"));
      document.head.append(s);
    });
  }
  const newCode = () => Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[(Math.random() * 24) | 0]).join("");
  const fmt = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const inviteUrl = () => `${location.origin}${location.pathname}?duel=${code}`;
  function setError(msg) { const e = $("#duel-error"); e.textContent = msg || ""; }
  function getName() {
    const n = ($("#duel-name").value || "").trim().slice(0, 16);
    if (!n) { setError("Choisis un pseudo."); return null; }
    try { localStorage.setItem("cpd:name", JSON.stringify(n)); } catch { /* */ }
    return n;
  }

  // ------------------------------------------------------------ réseau
  function sendAll(msg) { for (const c of conns.values()) if (c.open) c.send(msg); }
  function toHost(msg) { if (isHost) handleHost(myId, msg); else if (hostConn?.open) hostConn.send(msg); }
  let stateTimer = null;
  function broadcastState() {
    if (!isHost) return;
    clearTimeout(stateTimer);
    stateTimer = setTimeout(() => { sendAll({ t: "state", players, round }); render(); }, 120);
  }

  async function create() {
    const name = getName(); if (!name) return;
    setError("Création de la room…");
    try { await loadPeer(); } catch (e) { setError(e.message); return; }
    const tryOpen = (attempt) => {
      code = newCode();
      peer = new window.Peer(PREFIX + code, PEER_OPTS);
      peer.on("open", (id) => {
        isHost = true; myId = id; myName = name;
        players = { [id]: { name, score: 0, pct: 0, n: 0, solved: false, ms: null, gained: 0 } };
        peer.on("connection", (c) => {
          c.on("data", (m) => handleHost(c.peer, m));
          c.on("open", () => conns.set(c.peer, c));
          c.on("close", () => { conns.delete(c.peer); delete players[c.peer]; broadcastState(); maybeEndRound(); });
        });
        enterRoom();
      });
      peer.on("error", (e) => {
        if (e.type === "unavailable-id" && attempt < 4) { peer.destroy(); tryOpen(attempt + 1); return; }
        setError("Erreur réseau : " + (e.type || e.message));
      });
    };
    tryOpen(0);
  }

  let joinTimer = null;
  async function join(c, attempt = 0) {
    const name = getName(); if (!name) return;
    c = (c || $("#duel-code").value || "").trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) { setError("Le code fait 4 lettres."); return; }
    clearTimeout(joinTimer);
    try { peer?.destroy(); } catch { /* */ }
    setError(attempt ? "Nouvel essai de connexion…" : "Chargement…");
    try { await loadPeer(); } catch (e) { setError(e.message); return; }
    setError("Connexion au serveur…");
    peer = new window.Peer(PEER_OPTS);
    let opened = false;
    const fail = (msg) => { clearTimeout(joinTimer); try { peer?.destroy(); } catch { /* */ } peer = null; setError(msg); };
    joinTimer = setTimeout(() => {
      if (opened) return;
      if (attempt < 1) { join(c, attempt + 1); return; }
      fail("La connexion n'aboutit pas. Vérifie que l'hôte a toujours la page ouverte (onglet au premier plan), ou essaie en wifi plutôt qu'en 4G.");
    }, JOIN_TIMEOUT);
    peer.on("open", (id) => {
      myId = id; myName = name;
      setError("Connexion à l'hôte…");
      hostConn = peer.connect(PREFIX + c, { reliable: true });
      hostConn.on("open", () => {
        opened = true; clearTimeout(joinTimer);
        code = c; isHost = false;
        hostConn.send({ t: "hello", name }); enterRoom();
      });
      hostConn.on("data", handleClient);
      hostConn.on("close", () => { if (opened) { window.toast?.("L'hôte a quitté la room"); leave(true); } });
      hostConn.on("iceStateChanged", (st) => { if (st === "failed" && !opened) fail("Connexion directe impossible entre vos réseaux. Essayez tous en wifi, ou change d'hôte."); });
    });
    peer.on("error", (e) => {
      if (opened) return;
      if (e.type === "peer-unavailable") fail("Room introuvable : vérifie le code (ou l'hôte a fermé sa page).");
      else fail("Erreur réseau : " + (e.type || e.message));
    });
  }

  function leave(silent) {
    clearInterval(tick); clearTimeout(graceTimer);
    try { peer?.destroy(); } catch { /* */ }
    peer = null; hostConn = null; conns.clear(); players = {}; round = null; code = null; isHost = false;
    $("#duel-panel").hidden = true;
    document.body.classList.remove("in-duel");
    history.replaceState(null, "", location.pathname + location.hash);
    if (!silent) window.toast?.("Tu as quitté la room");
    if (Game.duel) Game.start();
  }

  // ------------------------------------------------------------ hôte : logique de jeu
  function handleHost(from, m) {
    const p = players[from];
    if (m.t === "hello") {
      players[from] = { name: String(m.name).slice(0, 16), score: 0, pct: 0, n: 0, solved: false, ms: null, gained: 0 };
      broadcastState();
      // un joueur qui arrive en pleine manche la rejoint
      if (round && round.state !== "over") conns.get(from)?.send({ t: "start", round });
      return;
    }
    if (!p) return;
    if (m.t === "progress" && !p.solved) { p.pct = m.pct; p.n = m.n; broadcastState(); }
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
    if (all.length && all.every((x) => x.solved)) endRound();
  }

  function startRound() {
    if (!isHost) return;
    const themes = Game.themes;
    const keys = Game.isAll() ? Object.keys(themes) : [Game.themeKey];
    let theme, idx, tries = 0;
    do {
      theme = keys[(Math.random() * keys.length) | 0];
      idx = (Math.random() * themes[theme].count) | 0;
    } while (usedArticles.has(theme + idx) && ++tries < 50);
    usedArticles.add(theme + idx);
    const mode = $("#duel-mode").value;
    round = { no: (round?.no || 0) + 1, theme, idx, mode, state: "play", graceEnds: 0, mystery: Game.mystery };
    for (const p of Object.values(players)) Object.assign(p, { pct: 0, n: 0, solved: false, ms: null, gained: 0 });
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
    if (m.t === "state") { players = m.players; round = m.round; render(); }
    if (m.t === "start") onStart(m.round);
    if (m.t === "grace") onGrace(m.seconds);
    if (m.t === "end") { players = m.players; round = m.round; onEnd(m.players, m.round); }
  }

  // ------------------------------------------------------------ événements communs
  async function onStart(r) {
    round = r;
    $("#dlg-duel-end").open && $("#dlg-duel-end").close();
    await Game.start({ theme: r.theme, idx: r.idx }, { duel: true, mystery: !!r.mystery });
    localStart = performance.now();
    window.toast?.(`Manche ${r.no} : c'est parti !`);
    clearInterval(tick); tick = setInterval(renderStatus, 500);
    render();
  }
  function onGrace(seconds) {
    if (round) { round.state = "grace"; round.graceEnds = Date.now() + seconds * 1000; }
    if (!Game.solved) window.toast?.(`Quelqu'un a trouvé ! Plus que ${seconds} s`);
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
  function onSolved() {
    const ms = Math.round(performance.now() - localStart);
    window.toast?.(`Trouvé en ${fmt(ms)} !`);
    toHost({ t: "solved", ms });
  }
  function onProgress(pct, n) {
    if (!code || !round || round.state === "over" || Game.solved) return;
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
    history.replaceState(null, "", `${location.pathname}?duel=${code}`);
    render();
    if (isHost) window.toast?.("Room créée : envoie le lien à tes potes !");
  }

  function render() {
    if (!code) return;
    $("#duel-code-label").textContent = code;
    $("#duel-host").hidden = !isHost;
    $("#duel-wait").hidden = isHost;
    const t = Game.themeKey === "tout" ? { emoji: "🎲", label: "Tous les thèmes" }
      : Game.mystery ? { emoji: "🕶️", label: "Thème mystère (caché)" } : Game.themes[Game.themeKey];
    $("#duel-theme").textContent = `${t.emoji} ${t.label}`;
    const busy = round && round.state !== "over";
    $("#duel-start").disabled = busy;
    $("#duel-start").textContent = round ? "Manche suivante" : "Lancer la manche";
    const list = Object.entries(players).sort((a, b) => b[1].score - a[1].score);
    $("#duel-players").innerHTML = list.map(([id, p]) => `
      <li class="${id === myId ? "me" : ""}">
        <span class="pname">${p.solved ? "✅" : busy ? "⏳" : "👤"} ${esc(p.name)}${id === myId ? " <i>(toi)</i>" : ""}</span>
        <span class="pscore">${p.score} pts</span>
        <span class="pbar"><i style="width:${p.pct || 0}%"></i></span>
        <span class="pmeta">${busy || round ? `${p.pct || 0} % · ${p.n || 0} essai${p.n > 1 ? "s" : ""}${p.solved && p.ms != null ? ` · ${fmt(p.ms)}` : ""}` : "prêt"}</span>
      </li>`).join("");
    renderStatus();
  }
  function renderStatus() {
    const el = $("#duel-status");
    if (!round) { el.textContent = isHost ? "Choisis un thème et un mode, puis lance la manche." : "En attente de l'hôte…"; el.className = "duel-status"; return; }
    if (round.state === "over") { el.textContent = `Manche ${round.no} terminée.`; el.className = "duel-status"; return; }
    if (round.state === "grace") {
      const left = Math.max(0, Math.ceil((round.graceEnds - Date.now()) / 1000));
      el.textContent = `⏱️ Plus que ${left} s pour trouver !`; el.className = "duel-status hot"; return;
    }
    el.textContent = `Manche ${round.no} · ${MODES[round.mode].label} · ${fmt(performance.now() - localStart)}`;
    el.className = "duel-status";
  }

  function showResults(ps, r) {
    const list = Object.entries(ps).sort((a, b) => b[1].gained - a[1].gained);
    const total = Object.entries(ps).sort((a, b) => b[1].score - a[1].score);
    const a = Game.art;
    $("#duel-end-title").textContent = a.title;
    $("#duel-end-link").href = "https://fr.wikipedia.org/wiki/" + encodeURIComponent((a.wiki || a.title).replace(/ /g, "_"));
    $("#duel-end-round").innerHTML = list.map(([id, p], i) => `
      <tr class="${id === myId ? "me" : ""}"><td>${["🥇", "🥈", "🥉"][i] || i + 1}</td><td>${esc(p.name)}</td>
      <td>${p.solved ? fmt(p.ms) : `${p.pct || 0} %`}</td><td class="num">+${p.gained}</td></tr>`).join("");
    $("#duel-end-total").innerHTML = total.map(([id, p], i) => `
      <tr class="${id === myId ? "me" : ""}"><td>${i + 1}</td><td>${esc(p.name)}</td><td class="num">${p.score} pts</td></tr>`).join("");
    $("#duel-end-next").hidden = !isHost;
    $("#duel-end-wait").hidden = isHost;
    $("#dlg-duel-end").showModal();
  }

  function openDialog(prefillCode) {
    try { const n = JSON.parse(localStorage.getItem("cpd:name") || "null"); if (n) $("#duel-name").value = n; } catch { /* */ }
    if (prefillCode) $("#duel-code").value = prefillCode;
    setError("");
    loadPeer().catch(() => {}); // on précharge la lib pendant que le joueur tape son pseudo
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
    $("#duel-leave").addEventListener("click", () => { if (confirm("Quitter la room ?")) leave(); });
    $("#duel-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(inviteUrl()); window.toast?.("Lien d'invitation copié !"); }
      catch { prompt("Copie ce lien :", inviteUrl()); }
    });
    $("#duel-mode").innerHTML = Object.entries(MODES).map(([k, m]) => `<option value="${k}">${m.label}</option>`).join("");
    $("#duel-mode").value = "g30";
    window.addEventListener("beforeunload", (e) => { if (code && round && round.state !== "over") { e.preventDefault(); e.returnValue = ""; } });
  }

  return {
    bind,
    onSolved, onProgress,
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
