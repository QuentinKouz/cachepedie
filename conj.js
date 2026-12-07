"use strict";
/* Mini-conjugueur français : à partir d'un infinitif, génère ses formes conjuguées
   (présent, imparfait, passé simple, futur, conditionnel, subjonctif, participes).
   Les formes sont comparées sans accents, donc « préfère » ↔ « prefere » suffit. */

const CONJ = (() => {
  const P6 = ["e", "es", "e", "ons", "ez", "ent"];
  const IMP = ["ais", "ais", "ait", "ions", "iez", "aient"];
  const FUT = ["ai", "as", "a", "ons", "ez", "ont"];
  const COND = IMP;
  const SUBJ = ["e", "es", "e", "ions", "iez", "ent"];
  const PS = {
    a: ["ai", "as", "a", "âmes", "âtes", "èrent"],
    i: ["is", "is", "it", "îmes", "îtes", "irent"],
    u: ["us", "us", "ut", "ûmes", "ûtes", "urent"],
    in: ["ins", "ins", "int", "înmes", "întes", "inrent"],
  };

  // [présent, radical imparfait, radical passé simple, type PS, radical futur, subj (je), subj (nous), p. passé, p. présent, formes en plus]
  const IRR = {
    "être": ["suis es est sommes êtes sont", "ét", "f", "u", "ser", "", "", "été", "étant", "sois soit soyons soyez soient"],
    "avoir": ["ai as a avons avez ont", "av", "e", "u", "aur", "", "", "eu", "ayant", "aie aies ait ayons ayez aient eue eus eues"],
    "aller": ["vais vas va allons allez vont", "all", "all", "a", "ir", "aill", "all", "allé", "allant", ""],
    "faire": ["fais fais fait faisons faites font", "fais", "f", "i", "fer", "fass", "fass", "fait", "faisant", ""],
    "dire": ["dis dis dit disons dites disent", "dis", "d", "i", "dir", "dis", "dis", "dit", "disant", ""],
    "pouvoir": ["peux peux peut pouvons pouvez peuvent", "pouv", "p", "u", "pourr", "puiss", "puiss", "pu", "pouvant", "puis"],
    "vouloir": ["veux veux veut voulons voulez veulent", "voul", "voul", "u", "voudr", "veuill", "voul", "voulu", "voulant", ""],
    "devoir": ["dois dois doit devons devez doivent", "dev", "d", "u", "devr", "doiv", "dev", "dû", "devant", "due dus dues"],
    "savoir": ["sais sais sait savons savez savent", "sav", "s", "u", "saur", "sach", "sach", "su", "sachant", ""],
    "voir": ["vois vois voit voyons voyez voient", "voy", "v", "i", "verr", "voi", "voy", "vu", "voyant", ""],
    "venir": ["viens viens vient venons venez viennent", "ven", "v", "in", "viendr", "vienn", "ven", "venu", "venant", ""],
    "tenir": ["tiens tiens tient tenons tenez tiennent", "ten", "t", "in", "tiendr", "tienn", "ten", "tenu", "tenant", ""],
    "prendre": ["prends prends prend prenons prenez prennent", "pren", "pr", "i", "prendr", "prenn", "pren", "pris", "prenant", ""],
    "mettre": ["mets mets met mettons mettez mettent", "mett", "m", "i", "mettr", "mett", "mett", "mis", "mettant", ""],
    "duire": ["duis duis duit duisons duisez duisent", "duis", "duis", "i", "duir", "duis", "duis", "duit", "duisant", ""],
    "truire": ["truis truis truit truisons truisez truisent", "truis", "truis", "i", "truir", "truis", "truis", "truit", "truisant", ""],
    "naître": ["nais nais naît naissons naissez naissent", "naiss", "naqu", "i", "naîtr", "naiss", "naiss", "né", "naissant", ""],
    "connaître": ["connais connais connaît connaissons connaissez connaissent", "connaiss", "conn", "u", "connaîtr", "connaiss", "connaiss", "connu", "connaissant", ""],
    "aître": ["ais ais aît aissons aissez aissent", "aiss", "", "u", "aîtr", "aiss", "aiss", "u", "aissant", ""],
    "crire": ["cris cris crit crivons crivez crivent", "criv", "criv", "i", "crir", "criv", "criv", "crit", "crivant", ""],
    "cevoir": ["çois çois çoit cevons cevez çoivent", "cev", "ç", "u", "cevr", "çoiv", "cev", "çu", "cevant", ""],
    "vrir": ["vre vres vre vrons vrez vrent", "vr", "vr", "i", "vrir", "vr", "vr", "vert", "vrant", ""],
    "frir": ["fre fres fre frons frez frent", "fr", "fr", "i", "frir", "fr", "fr", "fert", "frant", ""],
    "courir": ["cours cours court courons courez courent", "cour", "cour", "u", "courr", "cour", "cour", "couru", "courant", ""],
    "mourir": ["meurs meurs meurt mourons mourez meurent", "mour", "mour", "u", "mourr", "meur", "mour", "mort", "mourant", ""],
    "suivre": ["suis suis suit suivons suivez suivent", "suiv", "suiv", "i", "suivr", "suiv", "suiv", "suivi", "suivant", ""],
    "vivre": ["vis vis vit vivons vivez vivent", "viv", "véc", "u", "vivr", "viv", "viv", "vécu", "vivant", ""],
    "battre": ["bats bats bat battons battez battent", "batt", "batt", "i", "battr", "batt", "batt", "battu", "battant", ""],
    "eindre": ["eins eins eint eignons eignez eignent", "eign", "eign", "i", "eindr", "eign", "eign", "eint", "eignant", ""],
    "aindre": ["ains ains aint aignons aignez aignent", "aign", "aign", "i", "aindr", "aign", "aign", "aint", "aignant", ""],
    "oindre": ["oins oins oint oignons oignez oignent", "oign", "oign", "i", "oindr", "oign", "oign", "oint", "oignant", ""],
    "partir": ["pars pars part partons partez partent", "part", "part", "i", "partir", "part", "part", "parti", "partant", ""],
    "sortir": ["sors sors sort sortons sortez sortent", "sort", "sort", "i", "sortir", "sort", "sort", "sorti", "sortant", ""],
    "dormir": ["dors dors dort dormons dormez dorment", "dorm", "dorm", "i", "dormir", "dorm", "dorm", "dormi", "dormant", ""],
    "sentir": ["sens sens sent sentons sentez sentent", "sent", "sent", "i", "sentir", "sent", "sent", "senti", "sentant", ""],
    "mentir": ["mens mens ment mentons mentez mentent", "ment", "ment", "i", "mentir", "ment", "ment", "menti", "mentant", ""],
    "servir": ["sers sers sert servons servez servent", "serv", "serv", "i", "servir", "serv", "serv", "servi", "servant", ""],
    "croire": ["crois crois croit croyons croyez croient", "croy", "cr", "u", "croir", "croi", "croy", "cru", "croyant", ""],
    "boire": ["bois bois boit buvons buvez boivent", "buv", "b", "u", "boir", "boiv", "buv", "bu", "buvant", ""],
    "lire": ["lis lis lit lisons lisez lisent", "lis", "l", "u", "lir", "lis", "lis", "lu", "lisant", ""],
    "rire": ["ris ris rit rions riez rient", "ri", "r", "i", "rir", "ri", "ri", "ri", "riant", ""],
    "plaire": ["plais plais plaît plaisons plaisez plaisent", "plais", "pl", "u", "plair", "plais", "plais", "plu", "plaisant", ""],
    "valoir": ["vaux vaux vaut valons valez valent", "val", "val", "u", "vaudr", "vaill", "val", "valu", "valant", ""],
    "falloir": ["faut", "fall", "fall", "u", "faudr", "faill", "faill", "fallu", "", ""],
    "fuir": ["fuis fuis fuit fuyons fuyez fuient", "fuy", "fu", "i", "fuir", "fui", "fuy", "fui", "fuyant", ""],
    "asseoir": ["assieds assieds assied asseyons asseyez asseyent", "assey", "ass", "i", "assiér", "assey", "assey", "assis", "asseyant", "assoit assoient assise assises"],
    "vaincre": ["vaincs vaincs vainc vainquons vainquez vainquent", "vainqu", "vainqu", "i", "vaincr", "vainqu", "vainqu", "vaincu", "vainquant", ""],
    "conclure": ["conclus conclus conclut concluons concluez concluent", "conclu", "concl", "u", "conclur", "conclu", "conclu", "conclu", "concluant", ""],
    "cueillir": ["cueille cueilles cueille cueillons cueillez cueillent", "cueill", "cueill", "i", "cueiller", "cueill", "cueill", "cueilli", "cueillant", ""],
    "acquérir": ["acquiers acquiers acquiert acquérons acquérez acquièrent", "acquér", "acqu", "i", "acquerr", "acquièr", "acquér", "acquis", "acquérant", ""],
  };
  const KEYS = Object.keys(IRR).sort((a, b) => b.length - a.length);

  function fromSpec(spec, pre) {
    const [pres, imp, ps, psType, fut, sj, sj2, pp, ppr, extra] = spec;
    const out = [];
    const add = (s) => { if (s) out.push(pre + s); };
    pres.split(" ").forEach(add);
    IMP.forEach((e) => add(imp + e));
    if (PS[psType]) PS[psType].forEach((e) => add(ps + e));
    FUT.forEach((e) => add(fut + e));
    COND.forEach((e) => add(fut + e));
    if (sj) SUBJ.forEach((e, i) => add((i === 3 || i === 4 ? sj2 || sj : sj) + e));
    if (pp) ["", "e", "s", "es"].forEach((e) => add(pp + e));
    add(ppr);
    extra.split(" ").forEach(add);
    return out;
  }

  function regularER(w) {
    let s = w.slice(0, -2);
    const out = [w];
    const soft = (stem, end) => {
      // mangeons, mangeait ; (commençons : la cédille disparaît à la comparaison)
      if (/g$/.test(stem) && /^[aoâ]/.test(end)) return stem + "e" + end;
      return stem + end;
    };
    const push = (stem, ends) => ends.forEach((e) => out.push(soft(stem, e)));
    push(s, P6); push(s, IMP); push(s, PS.a); push(s, SUBJ);
    FUT.forEach((e) => out.push(w + e)); COND.forEach((e) => out.push(w + e));
    ["é", "ée", "és", "ées"].forEach((e) => out.push(s + e));
    out.push(soft(s, "ant"));
    // emploie / paie ; appelle / jette
    if (/y$/.test(s)) { const s2 = s.slice(0, -1) + "i"; ["e", "es", "ent"].forEach((e) => out.push(s2 + e)); FUT.concat(COND).forEach((e) => out.push(s2 + "er" + e)); }
    if (/[lt]$/.test(s)) { const s2 = s + s.slice(-1); ["e", "es", "ent"].forEach((e) => out.push(s2 + e)); FUT.concat(COND).forEach((e) => out.push(s2 + "er" + e)); }
    return out;
  }
  function regularIR(w) {
    const s = w.slice(0, -2);
    const out = [w];
    ["is", "it", "issons", "issez", "issent"].forEach((e) => out.push(s + e));
    IMP.forEach((e) => out.push(s + "iss" + e));
    PS.i.forEach((e) => out.push(s + e));
    FUT.concat(COND).forEach((e) => out.push(w + e));
    SUBJ.forEach((e) => out.push(s + "iss" + e));
    ["i", "ie", "ies", "issant"].forEach((e) => out.push(s + e));
    return out;
  }
  function regularRE(w) {
    const s = w.slice(0, -2);
    const out = [w];
    ["s", "", "ons", "ez", "ent"].forEach((e) => out.push(s + e));
    IMP.forEach((e) => out.push(s + e));
    PS.i.forEach((e) => out.push(s + e));
    FUT.concat(COND).forEach((e) => out.push(s + "r" + e));
    SUBJ.forEach((e) => out.push(s + e));
    ["u", "ue", "us", "ues", "ant"].forEach((e) => out.push(s + e));
    return out;
  }

  /** Formes conjuguées (repliées sans accents) d'un infinitif, ou null si ce n'en est pas un. */
  function forms(word, foldFn) {
    const w = word.toLowerCase();
    if (w.length < 3) return null;
    let list = null;
    for (const k of KEYS) {
      if (w.endsWith(k)) { list = fromSpec(IRR[k], w.slice(0, w.length - k.length)); break; }
    }
    if (!list) {
      if (/er$/.test(w) && w.length > 3) list = regularER(w);
      else if (/ir$/.test(w) && w.length > 3) list = regularIR(w);
      else if (/re$/.test(w) && /[dt]re$/.test(w)) list = regularRE(w);
    }
    if (!list) return null;
    list.push(w);
    return new Set(list.map(foldFn));
  }

  return { forms };
})();
