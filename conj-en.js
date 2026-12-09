"use strict";
/* Mini-conjugueur anglais : CONJ_EN.forms("be") → Set { "is", "are", "was", "were", "been", "being", "am", "be" }.
   Génère les formes possibles (les formes inutiles sont sans effet : seuls les mots présents dans le texte sont dévoilés). */
const CONJ_EN = (() => {
  const IRR = {
    be: "am is are was were been being", have: "has had having", do: "does did done doing", go: "goes went gone going",
    say: "says said saying", get: "gets got gotten getting", make: "makes made making", know: "knows knew known knowing",
    think: "thinks thought thinking", take: "takes took taken taking", see: "sees saw seen seeing", come: "comes came coming",
    give: "gives gave given giving", find: "finds found finding", tell: "tells told telling", become: "becomes became becoming",
    leave: "leaves left leaving", feel: "feels felt feeling", bring: "brings brought bringing", begin: "begins began begun beginning",
    keep: "keeps kept keeping", hold: "holds held holding", write: "writes wrote written writing", stand: "stands stood standing",
    hear: "hears heard hearing", mean: "means meant meaning", meet: "meets met meeting", run: "runs ran running",
    pay: "pays paid paying", sit: "sits sat sitting", speak: "speaks spoke spoken speaking", lie: "lies lay lain lying lied",
    lead: "leads led leading", read: "reads reading", grow: "grows grew grown growing", lose: "loses lost losing",
    fall: "falls fell fallen falling", send: "sends sent sending", build: "builds built building", understand: "understands understood understanding",
    draw: "draws drew drawn drawing", break: "breaks broke broken breaking", spend: "spends spent spending", rise: "rises rose risen rising",
    drive: "drives drove driven driving", buy: "buys bought buying", wear: "wears wore worn wearing", choose: "chooses chose chosen choosing",
    win: "wins won winning", sell: "sells sold selling", fight: "fights fought fighting", throw: "throws threw thrown throwing",
    catch: "catches caught catching", eat: "eats ate eaten eating", sing: "sings sang sung singing", swim: "swims swam swum swimming",
    fly: "flies flew flown flying", teach: "teaches taught teaching", ride: "rides rode ridden riding", shoot: "shoots shot shooting",
    steal: "steals stole stolen stealing", hide: "hides hid hidden hiding", bear: "bears bore born borne bearing",
    forget: "forgets forgot forgotten forgetting", beat: "beats beaten beating", drink: "drinks drank drunk drinking",
    hang: "hangs hung hanged hanging", lay: "lays laid laying", sleep: "sleeps slept sleeping", die: "dies died dying",
    tie: "ties tied tying", bite: "bites bit bitten biting", blow: "blows blew blown blowing", shake: "shakes shook shaken shaking",
    wake: "wakes woke woken waking", seek: "seeks sought seeking", sweep: "sweeps swept sweeping", swing: "swings swung swinging",
    strike: "strikes struck stricken striking", tear: "tears tore torn tearing", spread: "spreads spreading", put: "puts putting",
    set: "sets setting", cut: "cuts cutting", hit: "hits hitting", let: "lets letting", shut: "shuts shutting", quit: "quits quitting",
    forgive: "forgives forgave forgiven forgiving", freeze: "freezes froze frozen freezing", dig: "digs dug digging",
    hurt: "hurts hurting", lend: "lends lent lending", light: "lights lit lighting", ring: "rings rang rung ringing",
    sink: "sinks sank sunk sinking", slide: "slides slid sliding", spin: "spins spun spinning", split: "splits splitting",
    stick: "sticks stuck sticking", sting: "stings stung stinging", swear: "swears swore sworn swearing", wind: "winds wound winding",
  };
  const VOWEL = /[aeiou]/;
  const regular = (w) => {
    const out = [w, w + "s", w + "es"];
    if (/[^aeiou]y$/.test(w)) out.push(w.slice(0, -1) + "ies", w.slice(0, -1) + "ied", w + "ing");
    else out.push(w + "ed", w + "ing");
    if (w.endsWith("e")) out.push(w + "d", w.slice(0, -1) + "ing");
    if (w.endsWith("ie")) out.push(w.slice(0, -2) + "ying");
    // consonne finale doublée : stop → stopped, stopping ; plan → planned
    if (/[^aeiou][aeiou][bdfglmnprstz]$/.test(w) && w.length <= 5) out.push(w + w.slice(-1) + "ed", w + w.slice(-1) + "ing");
    return out;
  };
  const fold = (x) => x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return {
    /** Ensemble des formes (en minuscules, sans accents) d'un verbe à l'infinitif, ou null si le mot n'a pas l'air d'un verbe. */
    forms(word) {
      const w = fold(word);
      if (w.length < 2 || !/^[a-z]+$/.test(w) || !VOWEL.test(w)) return null;
      // verbe irrégulier : seulement sa liste (sinon « be » dévoilerait « bed » et « bees »)
      const set = new Set(IRR[w] ? IRR[w].split(" ") : regular(w));
      // un verbe irrégulier saisi sous sa forme de base ; on ne remonte pas depuis « went » (la forme conjuguée n'est pas un infinitif)
      set.delete(w);
      return set;
    },
  };
})();
window.CONJ_EN = CONJ_EN;
