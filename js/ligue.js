/* ============================================================
   LIGUE GALACTIQUE : clubs, divisions, montées et descentes, licences, quotas
   - 60 clubs répartis en 6 divisions de 10 (1 = Supernova League … 6 = Ligue Académie)
   - fin de saison : les 3 premiers peuvent monter (s'ils ont la licence), les 3 derniers descendent
   - licence = niveau de stade + budget, mesurés juste après le dernier match de la saison
   - quota de joueurs étrangers (planète d'origine différente de celle du club) selon la division
   - les équipes historiques (Snow Kids, Lightnings, Xenons…) sont les sélections nationales (mode Cup)
   Chargé avant app.js : ce fichier ne contient que des données et des fonctions appelées plus tard.
   ============================================================ */

// Divisions : [nom, nom court]. Index 1 = plus haute division.
const DIVS = [null, ['Supernova League', 'SNL'], ['Galactik League', 'GL'], ['Galactik League 2', 'GL2'], ['Division Stellaire', 'DS'], ['Division Orbitale', 'DO'], ['Ligue Académie', 'LA']];
const DVN = 6; // nombre de divisions
// Joueurs étrangers autorisés (hors réserve) selon la division.
const DVQ = [0, 6, 5, 4, 3, 2, 1];
// Licence pour JOUER dans une division (vérifiée pour monter) : niveau de stade, budget minimum (crédits).
const LIC = [null, { st: 6, b: 25000 }, { st: 5, b: 12000 }, { st: 4, b: 6000 }, { st: 3, b: 3000 }, { st: 2, b: 1000 }, { st: 1, b: 0 }];
// Montées / descentes par division (en fin de saison).
const DVUP = 3, DVDN = 3;

// Les 60 clubs : [nom, planète, division, niveau (1-20), couleur 1, couleur 2, forme, motif, symbole, formation, style de jeu, écusson existant]
// Le niveau règle la force des joueurs créés (≈ 48 + niveau × 1,4).
const LGC_RAW = [
  // ----- Supernova League -----
  ['Snow Kids FC', 'Akillian', 1, 18, '#6579ae', '#d71921', 0, 0, 0, '2-3-1', 4, '⟦sk⟧'],
  ['Xzion Thunder', 'Xzion', 1, 17, '#f2f2f2', '#2b6cff', 3, 1, 1, '2-1-3', 2],
  ['Paradisia Celestials', 'Paradisia', 1, 17, '#ff5fb0', '#ffffff', 5, 7, 4, '1-3-2', 3],
  ['Xenon Tide', 'Archipel Xenon', 1, 17, '#1fa86a', '#c6ff4a', 4, 3, 13, '2-2-2', 6],
  ['Umbra Imperium', 'Ombra', 1, 17, '#111216', '#8a6bff', 2, 5, 6, '3-2-1', 9],
  ['Kaldor Spiral', 'Kaldor', 1, 16, '#123a63', '#e9d36a', 1, 4, 14, '1-2-3', 5],
  ['Forge United', 'Unadar', 1, 16, '#4a2a1e', '#ff8a2a', 7, 6, 3, '3-1-2', 8],
  ['Binary FC', 'Technoïd', 1, 16, '#2a2f38', '#39e6ff', 3, 9, 10, '2-3-1', 1],
  ['Quasars', 'Hélion', 1, 16, '#0b0b1e', '#ffc83d', 1, 1, 0, '3-1-2', 7, '⟦~1.1.0.0b0b1e.ffc83d.ffffff⟧'],
  ['Vega Meteors', 'Vega', 1, 16, '#5b2fc9', '#ffb703', 6, 3, 18, '2-2-2', 2],
  // ----- Galactik League -----
  ['Cumulus', 'Xzion', 2, 15, '#5f6b82', '#ffd23f', 3, 0, 0, '2-1-3', 4, '⟦~3.0.0.5f6b82.ffd23f.ffffff⟧'],
  ['Nocturnes', 'Ombra', 2, 15, '#2a1b4a', '#c9ccd8', 2, 1, 6, '3-2-1', 8, '⟦~2.1.6.2a1b4a.c9ccd8.ffffff⟧'],
  ['Ibo Warriors', 'Wamba Prime', 2, 15, '#f07a1a', '#2c7a2c', 0, 5, 15, '1-3-2', 5],
  ['Echoes', 'Lyrrhia', 2, 15, '#6a45c8', '#ff8fd0', 5, 2, 13, '1-3-2', 3, '⟦~5.2.13.6a45c8.ff8fd0.ffffff⟧'],
  ['Titans', 'Kéthros', 2, 15, '#5a5f6b', '#c97a3a', 7, 0, 12, '3-2-1', 9, '⟦~7.0.12.5a5f6b.c97a3a.e8e8e8⟧'],
  ['Mirage', 'Sahélis', 2, 15, '#d9a441', '#7a3b1d', 4, 3, 7, '2-2-2', 7, '⟦~4.3.7.d9a441.7a3b1d.f4d08a⟧'],
  ['Magmas', 'Unadar', 2, 14, '#1c1612', '#ff7a1f', 6, 0, 12, '3-1-2', 6, '⟦~6.0.12.1c1612.ff7a1f.ffd08a⟧'],
  ['Black Comets', 'Pirates', 2, 14, '#0e0e10', '#e5484d', 2, 8, 18, '2-1-3', 6],
  ['Cyclope Athletic', 'Cyclopia', 2, 14, '#2f9a6b', '#0f2a1d', 1, 6, 16, '2-3-1', 1],
  ['Bubble Stars', 'Hektonïa', 2, 14, '#59c8ff', '#ffffff', 5, 4, 0, '1-2-3', 5],
  // ----- Galactik League 2 -----
  ['Tigres Rouges', 'Akillian', 3, 13, '#b8322b', '#f2c94c', 0, 0, 0, '2-3-1', 2, '⟦ti⟧'],
  ['Real Edén', 'Paradisia', 3, 13, '#ffffff', '#b07cff', 0, 6, 4, '2-2-2', 3],
  ['Corsaires de la Lagune', 'Archipel Xenon', 3, 13, '#0d5c63', '#f4d35e', 4, 1, 13, '3-1-2', 8],
  ['Tempête de Kaldor', 'Kaldor', 3, 13, '#2b3a67', '#9fd8ff', 3, 3, 1, '2-1-3', 6],
  ['Aurora Ysolde', 'Ysolde', 3, 13, '#1fb4d9', '#f2c6e8', 1, 7, 7, '1-3-2', 1],
  ['Circuit Rangers', 'Technoïd', 3, 12, '#3a3f4a', '#ffd23f', 3, 4, 10, '3-2-1', 9],
  ['Hélion Solaris', 'Hélion', 3, 12, '#ff9a2e', '#2a1400', 1, 0, 7, '2-2-2', 2],
  ['Atlético Sahélis', 'Sahélis', 3, 12, '#c2185b', '#f4d08a', 6, 4, 17, '1-2-3', 5],
  ['Ondines d’Hektonïa', 'Hektonïa', 3, 12, '#3ad1c9', '#1b3d6b', 5, 3, 13, '2-3-1', 4],
  ['Estrella Fugaz', 'Vega', 3, 12, '#ffb703', '#3d1a7a', 2, 2, 18, '3-1-2', 7],
  // ----- Division Stellaire -----
  ['Umbra Rovers', 'Ombra', 4, 11, '#3b2a5c', '#9b6bff', 0, 5, 6, '2-2-2', 6],
  ['Voltigeurs d’Arkos', 'Xzion', 4, 11, '#e8e8e8', '#4b74c4', 3, 2, 1, '1-3-2', 3],
  ['Jaguares de Wamba', 'Wamba Prime', 4, 11, '#f5c542', '#2a1a0a', 0, 3, 15, '2-1-3', 2],
  ['Acero Unadar', 'Unadar', 4, 11, '#6b7280', '#ff5a1f', 7, 1, 11, '3-2-1', 8],
  ['Bucaneros', 'Pirates', 4, 11, '#5a3a1a', '#f2f2f2', 2, 4, 3, '2-3-1', 5],
  ['Ojo Verde', 'Cyclopia', 4, 11, '#46e08a', '#16301f', 1, 0, 16, '1-2-3', 7],
  ['Neon Lagoon', 'Archipel Xenon', 4, 10, '#00c2a8', '#ff4fa3', 4, 9, 14, '2-2-2', 4],
  ['Kéthros Granite', 'Kéthros', 4, 10, '#8a8f99', '#2e3138', 7, 6, 12, '3-1-2', 9],
  ['Coro de Lyrrhia', 'Lyrrhia', 4, 10, '#9a6bd6', '#ffe0f2', 5, 1, 9, '1-3-2', 1],
  ['Les Voiles d’Ysolde', 'Ysolde', 4, 10, '#6fd3ee', '#ffffff', 6, 3, 13, '2-3-1', 3],
  // ----- Division Orbitale -----
  ['Jardins d’Éden', 'Paradisia', 5, 10, '#7bd389', '#ff8fd0', 5, 5, 4, '2-3-1', 3],
  ['Kaldor Drift', 'Kaldor', 5, 9, '#0f2c4c', '#ffffff', 3, 7, 14, '3-2-1', 8],
  ['Pixel Union', 'Technoïd', 5, 10, '#1d1f2a', '#7cff6b', 3, 8, 8, '2-1-3', 6],
  ['Vega Nova', 'Vega', 5, 9, '#3d1a7a', '#ffd23f', 1, 5, 0, '1-2-3', 2],
  ['Wamba Spirits', 'Wamba Prime', 5, 9, '#2c7a2c', '#f5c542', 0, 1, 15, '2-2-2', 5],
  ['Oasis FC', 'Sahélis', 5, 9, '#e8b04a', '#1f6f8b', 6, 6, 13, '3-1-2', 9],
  ['Cyclopia Rangers', 'Cyclopia', 5, 10, '#16301f', '#46e08a', 2, 3, 16, '1-3-2', 1],
  ['Xzion Sparks', 'Xzion', 5, 10, '#ffffff', '#ffd23f', 3, 3, 1, '2-1-3', 7],
  ['Unadar Rockets', 'Unadar', 5, 9, '#7a2a1a', '#ffb703', 7, 2, 17, '3-2-1', 6],
  ['Los Eclipsados', 'Ombra', 5, 10, '#0e0e18', '#ff7a1f', 2, 7, 6, '2-3-1', 4],
  // ----- Ligue Académie -----
  ['Paradisia Youth', 'Paradisia', 6, 7, '#ffc2e0', '#6a45c8', 5, 0, 9, '2-2-2', 3],
  ['Robo Juniors', 'Technoïd', 6, 6, '#a9b4c2', '#e5484d', 3, 6, 10, '3-1-2', 8],
  ['Corona Hélion', 'Hélion', 6, 7, '#ffd23f', '#ff5a1f', 1, 2, 7, '1-2-3', 5],
  ['Tambours d’Ibo', 'Wamba Prime', 6, 6, '#8a4a1a', '#f5c542', 0, 4, 15, '2-1-3', 2],
  ['Lyrrhia Harmonics', 'Lyrrhia', 6, 7, '#c9b8ff', '#3d1a7a', 5, 3, 13, '1-3-2', 1],
  ['Rocas de Kéthros', 'Kéthros', 6, 8, '#4a4f5a', '#d9a441', 7, 4, 12, '3-2-1', 9],
  ['Skull Raiders', 'Pirates', 6, 7, '#1a1a1a', '#ffd23f', 2, 6, 3, '2-3-1', 6],
  ['Hektonïa Splash', 'Hektonïa', 6, 8, '#1e88e5', '#bdf3ff', 5, 1, 13, '2-2-2', 4],
  ['Brumes d’Ysolde', 'Ysolde', 6, 6, '#9fb3d6', '#1d2b4a', 6, 5, 6, '1-2-3', 7],
  ['Marea Verde', 'Archipel Xenon', 6, 7, '#2d6a4f', '#c6ff4a', 4, 0, 13, '3-1-2', 3],
];
// Équipe historique dont chaque planète hérite son Fluide, son ballon et sa police (pour les nouveaux clubs).
const LG_SRC = {
  Akillian: 'Snow Kids', Ombra: 'Shadows', Paradisia: 'Team Paradisia', Xzion: 'Lightnings', 'Wamba Prime': 'Wambas', Unadar: 'Rykers',
  'Archipel Xenon': 'Xenons', Pirates: 'Pirates', Hektonïa: 'Elektras', Cyclopia: 'Cyclopes', Technoïd: 'Technodroids', Vega: 'Comet',
  Kaldor: 'Vortex', Ysolde: 'Ysolde', Hélion: 'Quasars', Lyrrhia: 'Echoes', Kéthros: 'Titans', Sahélis: 'Mirage',
};
// Écusson dessiné à partir des couleurs et motifs du club (code ⟦~forme.motif.symbole.c1.c2.c3⟧).
const lgCrest = (r) => r[11] || `⟦~${r[6]}.${r[7]}.${r[8]}.${r[4].slice(1)}.${r[5].slice(1)}.ffffff⟧`;
const LG_CLUBS = LGC_RAW.map((r) => ({ n: r[0], pl: r[1], dv: r[2], l: r[3], c1: r[4], c2: r[5], em: lgCrest(r), f: r[9], s: r[10] }));
const LGI = {}; // nom du club → fiche
LG_CLUBS.forEach((c) => (LGI[c.n] = c));

// Nom de la division d'un club, quota et licence.
const dvName = (d) => (DIVS[d] || DIVS[DVN])[0];
const dvOf = (t) => (t && t.dv) || DVN;
// Rang de la division en toutes lettres : « 1ʳᵉ division sur 6 » (1 = la plus haute) / « 1st division of 6 ».
const dvRank = (d) =>
  typeof LANG == 'function' && LANG() == 'en'
    ? d + (d == 1 ? 'st' : d == 2 ? 'nd' : d == 3 ? 'rd' : 'th') + ' division of ' + DVN
    : (d == 1 ? '1ʳᵉ' : d + 'ᵉ') + ' division sur ' + DVN;
const dvTeams = (d) => (S && S.teams ? S.teams.filter((t) => !t.nat && dvOf(t) == d) : []);
// Un joueur est-il étranger pour ce club ? (planète d'origine différente de celle du club)
const lgFor = (p, t) => planet(p.og || t.name) != planet(t.name);
// Nombre d'étrangers dans l'effectif actif (hors réserve).
const lgFgN = (t) => t.sq.filter((p) => p && !p.rv && lgFor(p, t)).length;
const lgQuota = (t) => DVQ[dvOf(t)];
// Le club peut-il accueillir ce joueur sans dépasser son quota d'étrangers ?
function lgCan(t, p) {
  if (!S || S.ctx == 'C' || !t || t.nat) return true;
  if (!lgFor(p, t)) return true;
  return lgFgN(t) < lgQuota(t);
}
// Message affiché quand le quota bloque un recrutement du joueur.
function lgNo(p) {
  const t = me();
  return `Quota d’étrangers atteint en ${dvName(dvOf(t))} (${lgQuota(t)} maximum). ${p ? p.n + ' vient de ' + planet(p.og || '') + '. ' : ''}Placez un joueur étranger en réserve ou recrutez un joueur de ${planet(t.name)}.`;
}

// ---------- Création des données dérivées (au chargement d'app.js) ----------
// Les nouveaux clubs reçoivent le Fluide, le ballon et la police de l'équipe historique de leur planète,
// avec leurs propres couleurs.
function lgInherit() {
  LG_CLUBS.forEach((c) => {
    const src = LG_SRC[c.pl];
    PL[c.n] = c.pl;
    if (!PAL[c.n]) PAL[c.n] = [c.c1, c.c2];
    if (!ACC[c.n]) ACC[c.n] = c.c2;
    if (src) {
      if (!FX[c.n] && FX[src]) FX[c.n] = { ...FX[src] };
      if (!TEAMBALL[c.n] && TEAMBALL[src]) TEAMBALL[c.n] = TEAMBALL[src];
      if (!TFN[c.n] && TFN[src]) TFN[c.n] = TFN[src];
    }
    if (!BIO[c.n])
      BIO[c.n] = [
        c.pl,
        `Club de ${c.pl} engagé en ${dvName(c.dv)}. ${c.dv <= 2 ? 'Habitué des sommets, il vise les titres chaque saison.' : c.dv <= 4 ? 'Ambitieux, il rêve de rejoindre l’élite de la Ligue Galactique.' : 'Club formateur aux moyens modestes, il compte sur les talents de sa planète.'}`,
      ];
  });
  if (TEAM_IMG['Snow Kids'] && !TEAM_IMG['Snow Kids FC']) TEAM_IMG['Snow Kids FC'] = TEAM_IMG['Snow Kids'];
  if (TEAM_IMG['Tigres Rouges'] === undefined) delete TEAM_IMG['Tigres Rouges'];
}

// ---------- Calendrier : chaque division joue son propre championnat, journées alignées ----------
function lgSched() {
  const R = [];
  for (let d = 1; d <= DVN; d++) {
    const ix = S.teams.map((t, i) => i).filter((i) => !S.teams[i].nat && dvOf(S.teams[i]) == d);
    sched(ix.length).forEach((r, k) => {
      R[k] = R[k] || [];
      r.forEach(([a, b]) => R[k].push([ix[a], ix[b]]));
    });
  }
  return R;
}

// ---------- Données de licence des clubs IA ----------
// Chaque club IA a un stade (t.ast) et un budget (t.ab) fictifs, cohérents avec sa division.
function lgAiInit(t) {
  const d = dvOf(t),
    need = LIC[Math.max(1, d - 1)];
  t.ast = Math.max(1, Math.min(8, LIC[d].st + (Math.random() < 0.8 ? 1 : 0)));
  t.ab = Math.round((need.b || 1000) * (0.85 + Math.random() * 1.0));
}

// ---------- Fin de saison : licences, montées, descentes ----------
// Vérifie la licence d'un club pour la division visée. Pour le club du joueur : stade et budget
// mesurés juste après son dernier match (S.lsn). Renvoie la liste des conditions manquantes.
function lgLic(t, d) {
  const L = LIC[d],
    miss = [];
  if (t === me()) {
    const z = S.lsn || { st: S.st, cash: S.cash };
    if (z.st < L.st) miss.push(`stade niveau ${L.st} (vous : ${z.st})`);
    if (z.cash < L.b) miss.push(`budget de ${money(L.b)} (vous : ${money(z.cash)})`);
  } else {
    if ((t.ast || 1) < L.st) miss.push('stade trop petit');
    if ((t.ab || 0) < L.b) miss.push('budget insuffisant');
  }
  return miss;
}
// Calcule les mouvements entre divisions (appelé juste après la dernière journée).
function lgSeasonEnd() {
  if (!S || S.ctx == 'C' && S.mode != 'D') return;
  const teams = S.ctx == 'C' ? (S.alt ? S.alt.teams : []) : S.teams;
  if (!teams.length) return;
  const tbl = {},
    up = {},
    dn = {},
    refus = [];
  for (let d = 1; d <= DVN; d++) tbl[d] = stdg(teams.filter((t) => !t.nat && dvOf(t) == d));
  for (let d = 2; d <= DVN; d++) {
    up[d] = [];
    tbl[d].slice(0, DVUP).forEach((t, k) => {
      const miss = lgLic(t, d - 1);
      if (!miss.length) up[d].push(t);
      else refus.push([t, d, k + 1, miss]);
    });
  }
  // Descentes : les derniers de chaque division, autant que de montées venues d'en dessous (repêchage sinon).
  for (let d = 1; d < DVN; d++) {
    const n = Math.min(DVDN, (up[d + 1] || []).length);
    dn[d] = n ? tbl[d].slice(-n) : [];
  }
  S.dvr = {
    sn: S.season,
    rk: Object.fromEntries(Object.entries(tbl).map(([d, L]) => [d, L.map((t) => t.name)])),
    up: Object.fromEntries(Object.entries(up).map(([d, L]) => [d, L.map((t) => t.name)])),
    dn: Object.fromEntries(Object.entries(dn).map(([d, L]) => [d, L.map((t) => t.name)])),
    refus: refus.map(([t, d, r, m]) => [t.name, d, r, m]),
  };
  // Bilan pour le club du joueur
  const u = me();
  if (!u || u.nat) return;
  const d = dvOf(u),
    rk = tbl[d].indexOf(u) + 1,
    mine = refus.find((x) => x[0] === u);
  let txt = `Classement final en ${dvName(d)} : ${rk}e sur ${tbl[d].length}.\n\n`;
  if ((up[d] || []).includes(u)) txt += `🎉 Montée validée ! La saison prochaine, ${u.name} jouera en ${dvName(d - 1)}. Licence accordée : stade et budget conformes.`;
  else if (mine) txt += `Vous avez terminé dans les ${DVUP} premiers, mais la licence pour la ${dvName(d - 1)} est refusée. Il manque : ${mine[3].join(' ; ')}.\nLe club reste en ${dvName(d)}.`;
  else if ((dn[d] || []).includes(u)) txt += `Relégation : ${u.name} descend en ${dvName(d + 1)}. Le quota d’étrangers y passe à ${DVQ[d + 1]}.`;
  else if (d == 1 && rk == 1) txt += '🏆 Champion de la Supernova League : le sommet de la Ligue Galactique !';
  else if (d > 1 && rk <= DVUP) txt += 'Montée impossible cette fois.';
  else if (d < DVN && rk > tbl[d].length - DVDN) txt += `Vous évitez la descente : pas assez de clubs montent de la ${dvName(d + 1)} cette saison, ${u.name} est repêché.`;
  else txt += `${u.name} reste en ${dvName(d)} la saison prochaine.`;
  const ups = [];
  for (let k = 2; k <= DVN; k++) if ((up[k] || []).length) ups.push(`${dvName(k)} → ${dvName(k - 1)} : ${up[k].map((t) => t.name).join(', ')}`);
  if (ups.length) txt += '\n\nMontées de la saison :\n• ' + ups.join('\n• ');
  if (refus.length) txt += '\n\nLicences refusées : ' + refus.map(([t, dd]) => `${t.name} (${dvName(dd)})`).join(', ') + '.';
  mail('Ligue Galactique : montées et descentes', txt);
}
// Applique les mouvements au début de la nouvelle saison (avant le calendrier).
function lgApply() {
  const r = S.dvr;
  if (!r || r.done) return;
  const by = (n) => S.teams.find((t) => t.name == n);
  for (let d = 2; d <= DVN; d++) (r.up[d] || []).forEach((n) => by(n) && (by(n).dv = d - 1));
  for (let d = 1; d < DVN; d++) (r.dn[d] || []).forEach((n) => by(n) && (by(n).dv = d + 1));
  // Les clubs IA font évoluer stade et budget pour la saison suivante.
  S.teams.forEach((t) => {
    if (t.nat || t === me()) return;
    if ((t.ast || 1) <= LIC[Math.max(1, dvOf(t) - 1)].st - 1 || Math.random() < 0.3) t.ast = Math.min(8, (t.ast || 1) + 1);
    lgAiBudget(t);
  });
  r.done = 1;
}
const lgAiBudget = (t) => {
  const d = dvOf(t),
    need = LIC[Math.max(1, d - 1)];
  t.ab = Math.round((need.b || 1000) * (0.85 + Math.random() * 1.0));
};
// Rappel de mi-saison : où en est la licence pour la division du dessus ?
function lgMidMail() {
  const u = me();
  if (!u || u.nat || S.ctx == 'C') return;
  const d = dvOf(u);
  if (d <= 1) return;
  const L = LIC[d - 1],
    ok = (b) => (b ? '✅' : '❌');
  mail(
    'Licence : point de mi-saison',
    `Manager,\n\nPour monter en ${dvName(d - 1)}, il faut finir dans les ${DVUP} premiers ET obtenir la licence, vérifiée juste après votre dernier match de la saison :\n` +
      `${ok(S.st >= L.st)} Stade niveau ${L.st} (actuel : ${S.st})\n${ok(S.cash >= L.b)} Budget d’au moins ${money(L.b)} (actuel : ${money(S.cash)})\n\n` +
      `Rappel : si le budget est négatif après le dernier match, la direction vous renvoie et la partie est perdue.`,
  );
}

// ---------- Choix du point de départ ----------
// Le club commence dans sa division ; en option, il repart de la Ligue Académie (il échange sa place
// avec un club de la Ligue Académie tiré au hasard).
function lgStartLow(ti) {
  const u = S.teams[ti];
  if (!u || dvOf(u) == DVN) return;
  const L = S.teams.filter((t) => t !== u && !t.nat && dvOf(t) == DVN),
    o = L[(Math.random() * L.length) | 0];
  if (o) o.dv = u.dv;
  u.dv = DVN;
}

// ---------- Quota : réserve obligatoire ----------
// Si le club du joueur a trop d'étrangers hors réserve, une fenêtre l'oblige à en placer en réserve.
const lgOver = () => !!(S && S.ctx != 'C' && me() && !me().nat && lgFgN(me()) > lgQuota(me()));
function lgRv(i) {
  const t = me(),
    p = t.sq[i];
  if (!p || p.rv || !lgFor(p, t)) return;
  const k = t.lu.indexOf(i);
  p.rv = 1;
  if (k >= 0) autoLU(t);
  V.sel = null;
  save();
  render();
}
function lgOverView() {
  const t = me(),
    q = lgQuota(t),
    n = lgFgN(t),
    L = t.sq.map((p, i) => [p, i]).filter(([p]) => !p.rv && lgFor(p, t));
  return `<div class="mo" style="z-index:150"><div class="card" role="dialog" aria-modal="true" aria-labelledby="lgot" style="max-width:520px;width:100%;max-height:90vh;overflow:auto">
<b id="lgot" style="font-size:18px">Trop de joueurs étrangers</b>
<p>En ${dvName(dvOf(t))}, ${t.name} peut aligner au plus <b>${q}</b> joueur${q > 1 ? 's' : ''} venant d’une autre planète que ${planet(t.name)}. Vous en avez <b>${n}</b> hors réserve.</p>
<p class="mu">Choisissez ${n - q} joueur${n - q > 1 ? 's' : ''} à placer en réserve. Ils ne pourront plus jouer, mais vous pourrez les vendre ou les prêter. Recrutez ensuite des joueurs de ${planet(t.name)}.</p>
${L.map(([p, i]) => `<div class="row" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd)"><span style="flex:1"><b>${p.n}</b> <span class="mu">· ${p.p} · ${p.o} · ${planet(p.og || '')}</span></span><button onclick="lgRv(${i})">En réserve</button></div>`).join('')}
</div></div>`;
}

// ---------- Fin de partie : budget négatif après le dernier match ----------
function lgLostView() {
  return `<div class="mo" style="z-index:160"><div class="card" role="dialog" aria-modal="true" aria-labelledby="lglt" style="max-width:480px;width:100%;text-align:center">
<b id="lglt" style="font-size:20px">Partie perdue</b>
<p>La saison s’est terminée avec un budget négatif (${money(S.lsn ? S.lsn.cash : S.cash)}). Le conseil d’administration met fin à votre contrat : la Ligue retire sa licence au club.</p>
<p class="mu">Commencez une nouvelle carrière pour retenter votre chance.</p>
<div class="ctl" style="justify-content:center"><button class="p" onclick="lgQuit()">Retour au menu</button></div></div></div>`;
}
function lgQuit() {
  S = null;
  V.menu = 1;
  V.tab = 'ov';
  render();
}

// ---------- Argent : affichage en millions ----------
// 1 crédit du jeu = 1 000 ; 5 000 crédits s'affichent « 5,0 M », 692 crédits « 692 k ».
function money(v) {
  v = Math.round(+v || 0);
  const s = v < 0 ? '−' : '',
    a = Math.abs(v);
  const dc = typeof LANG == 'function' && LANG() == 'en' ? '.' : ',';
  if (a >= 1000) return s + (a / 1000).toFixed(a >= 100000 ? 0 : 1).replace('.', dc) + ' M';
  return s + a + ' k';
}
// Message du quota quand le joueur tente de recruter un étranger de trop.
function lgToast(p) {
  try {
    ntf({ i: 'mail', l: 'Recrutement', t: 'Quota d’étrangers atteint', s: lgNo(p), tp: 'u', d: 8000 });
  } catch (e) {}
  V.pn = lgNo(p);
  render();
}

// ---------- Nouvelle carrière : division de départ ----------
// Encadré du club choisi : sa division, son quota, et le choix du point de départ.
function clbDiv(c) {
  const d = LGI[c.n].dv,
    low = V.dv0 == 'bas' && d < DVN;
  return `<div class="cxf"><b>🏟️ Division : ${dvName(d)}</b><div class="mu">Joueurs étrangers autorisés : ${DVQ[d]} · ${d == 1 ? 'division suprême' : 'les 3 premiers peuvent monter (licence : stade et budget)'}</div>
${d < DVN ? `<div class="ctl" role="radiogroup" aria-label="Point de départ" style="margin-top:8px"><button role="radio" aria-checked="${!low}" class="${!low ? 'p' : ''}" onclick="V.dv0='club';render()">Commencer en ${dvName(d)}</button><button role="radio" aria-checked="${low}" class="${low ? 'p' : ''}" onclick="V.dv0='bas';render()">Repartir de la ${dvName(DVN)}</button></div>${low ? `<div class="mu" style="margin-top:6px">Le club garde son effectif mais démarre tout en bas : ${DVQ[DVN]} seul joueur étranger autorisé.</div>` : ''}` : ''}</div>`;
}

// ---------- Économie de la Ligue ----------
// Multiplicateur des revenus de match selon la division (1 = Supernova League).
const DVM = [1, 3, 2.4, 1.8, 1.4, 1.1, 0.8];
// Stade : 8 niveaux. Capacité et coût pour passer au niveau suivant (en crédits ; 1 000 crédits = 1 M).
const STMAX = 8;
const STCAP = [0, 2000, 4000, 7000, 11000, 16000, 24000, 35000, 50000];
const STCOST = [0, 1500, 2500, 3500, 4500, 8000, 12000, 18000];
const stCap = () => STCAP[Math.max(1, Math.min(STMAX, S.st || 1))];
const stCost = () => STCOST[Math.max(1, Math.min(STMAX - 1, S.st || 1))];
