// ============================================================================
//  GALACTIK MANAGER — js/app.js  (le jeu : toute la logique)
// ----------------------------------------------------------------------------
//  COMMENT S'Y RETROUVER (pour quelqu'un qui code peu) :
//   • Les grands titres comme celui-ci (lignes de « = ») marquent les grandes
//     parties. Utilise la recherche de ton éditeur (Ctrl+F) pour les trouver.
//   • Avant chaque fonction, un commentaire « // … » dit à quoi elle sert.
//   • S = l'état de la partie (argent, joueurs, calendrier…).
//     V = l'état de l'écran (onglet ouvert, fenêtre ouverte…).
//     ST = les paramètres du joueur (son, musique, notifications…).
//   • render() redessine tout l'écran. Après avoir changé S ou V, on l'appelle.
//   • Les textes affichés sont en français entre guillemets ou accents graves.
//
//  AUTRES FICHIERS :
//   • index.html        : la page (squelette) qui charge tout le reste.
//   • css/style.css     : l'apparence (couleurs, tailles, animations).
//   • css/donnees.css   : grandes images intégrées au style (ne pas modifier).
//   • js/images.js      : portraits, logos et images intégrés (ne pas modifier).
//   • music/playlist.js : liste des musiques (modifiable sans toucher au code).
//   • version.json      : numéro de version (sert à prévenir d'une mise à jour).
//
//  CONSEILS : après chaque modification, recharge la page avec Ctrl+F5.
//  Si le jeu reste blanc, ouvre la console du navigateur (F12) : l'erreur
//  indique le numéro de ligne à corriger.
// ============================================================================


// ======================================================================
// DONNÉES DE BASE : ÉQUIPES, JOUEURS ET RÉGLAGES
// ======================================================================
// Liste des équipes de la ligue : [nom, niveau (1 à 20), icône]. Le niveau influence la force des
// joueurs créés pour l'équipe.
// La Ligue compte 60 clubs (voir js/ligue.js) ; les équipes historiques sont les sélections de la Cup.
let T = LG_CLUBS.map((c) => [c.n, c.l, c.em]);
// Joueurs célèbres de la série, placés dans leur équipe d'origine : [nom, poste (GK/DEF/MID/ATT),
// note générale].
const C = {
  'Snow Kids FC': [
    ['D’Jok', 'ATT', 84],
    ['Micro-Ice', 'ATT', 80],
    ['Sinedd', 'ATT', 82],
    ['Rocket', 'MID', 78],
    ['Tia', 'MID', 76],
    ['Mei', 'DEF', 74],
    ['Thran', 'DEF', 72],
    ['Ahito', 'GK', 76],
  ],
  'Xzion Thunder': [
    ['Warren', 'ATT', 80],
    ['Sarlight', 'DEF', 74],
    ['Nitro', 'MID', 76],
  ],
  'Xenon Tide': [['Luur', 'ATT', 85]],
  'Forge United': [['Kernor', 'GK', 78]],
  'Ibo Warriors': [['Lune-Zeara', 'DEF', 72]],
  'Black Comets': [['Stevens', 'DEF', 70]],
};
// Petites aides affichées une seule fois (astuces déjà vues) : mémorisé dans le navigateur.
let A = {};
try {
  A = JSON.parse(localStorage.getItem('gm_a') || '{}');
} catch (e) {}
// Contraste élevé : activé par défaut (tant que le joueur n'a pas fait son choix).
if (A.hc === undefined) A.hc = 1;

/* ===== Paramètres ===== */

// ======================================================================
// RÉGLAGES DU JOUEUR (PARAMÈTRES)
// ======================================================================
// Valeurs PAR DÉFAUT des paramètres (son, musique, notifications, zoom…). Pour changer un réglage
// de départ, modifier la valeur ici.
const STD = {
  ntm: 1,
  crm: 1,
  ntu: 1,
  ntk: 1,
  nta: 1,
  mus: 1,
  mwh: {},
  musv: 20,
  mtn: 1,
  mshuf: 1,
  mdis: [],
  mord: [],
  zoom: 0,
  hc: 1,
  rm: 0,
  snd: 1,
  vol: 20,
  su: 1,
  sm: 1,
  sn: 1,
  kb: 1,
  uxa: 1, // animations de l'interface (js/ux.js)
  hpb: 1,
  sbm: 0, // menu latéral : 0 = classique, 1 = tiroir réduit (icônes seulement)
  as: 1,
  cf: 1,
  sp: 1,
  ht: 1,
  an: 1,
  an3d: 1,
  ancut: 1,
  anfl: 1,
  anamb: 1,
  anp: 0,
  anlite: 0,
};
// Les paramètres actuels du joueur (fusion des valeurs par défaut et de ce qui est enregistré dans
// le navigateur).
let ST = { ...STD };
try {
  const o = JSON.parse(localStorage.getItem('gm_set') || 'null');
  if (o) ST = { ...STD, ...o };
  else {
    ST.zoom = A.big ? 1 : 0;
    ST.hc = A.hc ? 1 : 0;
  }
  // Une seule fois : le contraste élevé passe à « activé » pour tous (le joueur peut ensuite le couper).
  if (!A.hcm) {
    A.hcm = 1;
    A.hc = 1;
    ST.hc = 1;
    localStorage.setItem('gm_a', JSON.stringify(A));
  }
} catch (e) {}
// À chaque lancement du jeu, le volume des sons et celui de la musique repartent à 20 %.
ST.vol = 20;
ST.musv = 20;
// Enregistre les paramètres dans le navigateur.
const stSave = () => {
  try {
    localStorage.setItem('gm_set', JSON.stringify(ST));
  } catch (e) {}
};
// Volume « ressenti » : l'oreille perçoit le volume de façon logarithmique. Avec un réglage linéaire,
// presque tout se joue entre 0 et 30 % et le reste semble identique (l'impression de 3 crans).
// Cette courbe (loi de Stevens : intensité ressentie ∝ amplitude^0,6) fait que 20 % sonne vraiment
// comme 20 % du maximum, et que chaque pour-cent compte autant que les autres.
function volA(v) {
  v = Math.max(0, Math.min(100, +v || 0)) / 100;
  return Math.pow(v, 5 / 3);
}
// Applique les volumes sans à-coup (le gain glisse en 60 ms au lieu de sauter : pas de grésillement).
function volApply() {
  try {
    const t = AX.c ? AX.c.currentTime : 0;
    if (AX.m) AX.m.gain.setTargetAtTime(volA(ST.vol) * 0.3, t, 0.02);
    if (MU.g) {
      MU.g.gain.cancelScheduledValues(t);
      MU.g.gain.setTargetAtTime(volA(ST.musv) * 0.35, t, 0.02);
    }
    if (MU.el) MU.el.volume = Math.min(1, volA(ST.musv));
  } catch (e) {}
}
// Curseur de volume (0 à 100 %, au pour-cent près) avec sa valeur affichée et sa barre remplie.
function volSlider(k, lab, extra) {
  const v = Math.round(ST[k] || 0);
  return `<label class="stl vsl"><span><b>${lab}</b></span><span class="vsw"><input type="range" min="0" max="100" step="1" value="${v}" style="--p:${v}%" aria-label="${lab}" oninput="volIn('${k}',this)" ${extra || ''}><output>${v} %</output></span></label>`;
}
function volIn(k, el) {
  const v = +el.value;
  el.style.setProperty('--p', v + '%');
  const o = el.nextElementSibling;
  if (o) o.textContent = v + ' %';
  setS(k, v);
}
// Change un paramètre (k = nom, v = valeur), l'enregistre et met l'interface à jour.
function setS(k, v) {
  ST[k] = v;
  if (k == 'zoom') A.big = v > 0;
  if (k == 'hc') A.hc = !!v;
  if (k == 'sp') {
    V.sp = v;
    if (V.iv) loop();
  }
  if (k == 'vol' || k == 'snd') sfxInit();
  if (k == 'mus' || k == 'musv' || k == 'mshuf') musSync(k);
  try {
    localStorage.setItem('gm_a', JSON.stringify(A));
  } catch (e) {}
  stSave();
  try {
    MAN.amb.set();
    if (k == 'an' || k == 'anlite') {
      MAN.st.bgk = '';
    }
  } catch (e) {}
  if (k == 'musv') return;
  if (k == 'vol') {
    volApply();
    return;
  }
  render();
}
// Remet tous les paramètres à leurs valeurs par défaut.
function stReset() {
  ST = { ...STD };
  A.big = 0;
  A.hc = 1;
  V.sp = 1;
  try {
    localStorage.setItem('gm_a', JSON.stringify(A));
  } catch (e) {}
  stSave();
  render();
}
// Boîte à outils audio partagée (contexte Web Audio, volume général).
const AX = { c: null, m: null, t: 0 };
/* GFM Tracks : liste des pistes. Pour ajouter une vraie piste, ajoutez src:'adresse du fichier audio' (mp3/ogg) ;
   sans src, la piste est générée par synthèse (pistes d'exemple). */

// ======================================================================
// MUSIQUE : LECTEUR, LISTE ET ORDRE DES PISTES
// ======================================================================
// Liste des pistes. Elle se remplit depuis le fichier music/playlist.js (à modifier pour ajouter
// ou retirer une musique).
const MUS = [];
/* La liste des musiques se trouve dans le fichier music/playlist.js (à côté de la page). */
(window.GFM_PLAYLIST || []).forEach((x) => MUS.push(x));
// État du lecteur de musique (piste en cours, minuteur…).
const MU = { cur: null, tm: null, g: null, el: null, nx: 0, step: 0, bars: 0, nb: null, tt: null, kicked: 0, first: 1, fz: 0 };
// Première musique jouée à chaque lancement du jeu : toujours « Galactik Football Anthem »,
// quels que soient l'ordre, la lecture aléatoire ou les pistes désactivées.
const musIntro = () => MUS.find((x) => /galactik[\s-]*football[\s-]*anthem/i.test(x.t + ' ' + (x.src || '')));
// Petites fonctions utilitaires de la musique : où jouer (menu ou match), piste visible, piste
// autorisée, ordre choisi par le joueur.
const musCtxN = () => {
    try {
      return V && V.m && !V.m.done ? 'match' : 'menu';
    } catch (e) {
      return 'menu';
    }
  },
  musWh = (x) => (ST.mwh || {})[x.id] || 'both',
  musVis = (x) => !x.lk || (typeof unl == 'function' && unl(x.lk)),
  musAllow = (x) =>
    musVis(x) && !(ST.mdis || []).includes(x.id) && (musWh(x) == 'both' || musWh(x) == musCtxN()),
  musOrd = () => {
    const o = ST.mord || [],
      ix = (x) => {
        const i = o.indexOf(x.id);
        return i < 0 ? 1e3 + MUS.indexOf(x) : i;
      };
    return MUS.slice().sort((a, b) => ix(a) - ix(b));
  },
  musEn = () => musOrd().filter(musAllow);
// Prépare le moteur audio (démarre le contexte audio du navigateur).
function musCtx() {
  if (!AX.c) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AX.c = new C();
    AX.m = AX.c.createGain();
    AX.m.gain.value = volA(ST.vol) * 0.3;
    AX.m.connect(AX.c.destination);
  }
  if (AX.c.state == 'suspended') AX.c.resume();
  if (!MU.g) {
    MU.g = AX.c.createGain();
    MU.g.connect(AX.c.destination);
  }
  MU.g.gain.cancelScheduledValues(0);
  MU.g.gain.value = volA(ST.musv) * 0.35;
  return AX.c;
}
// Joue une note synthétique (utilisé par les pistes générées sans fichier).
function musTone(f, t, d, type, v, fc) {
  const c = AX.c,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = type;
  o.frequency.value = f;
  
  if (fc) {
    const b = c.createBiquadFilter();
    b.type = 'lowpass';
    b.frequency.value = fc;
    o.connect(b);
    b.connect(g);
  } else o.connect(g);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  g.connect(MU.g);
  o.start(t);
  o.stop(t + d + 0.05);
}
// Génère un son de grosse caisse (pistes synthétiques).
function musKick(t) {
  const c = AX.c,
    o = c.createOscillator(),
    g = c.createGain();
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(g);
  g.connect(MU.g);
  o.start(t);
  o.stop(t + 0.2);
}
// Génère un son de charleston (pistes synthétiques).
function musHat(t) {
  const c = AX.c;
  if (!MU.nb) {
    const b = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    MU.nb = b;
  }
  const s = c.createBufferSource(),
    g = c.createGain(),
    f = c.createBiquadFilter();
  s.buffer = MU.nb;
  f.type = 'highpass';
  f.frequency.value = 7000;
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(f);
  f.connect(g);
  g.connect(MU.g);
  s.start(t);
}
// Joue une mesure d'une piste synthétique.
function musStep(tr, s, t) {
  const n = tr.sc.length,
    nf = (d, o) => 110 * Math.pow(2, (tr.k + tr.sc[((d % n) + n) % n] + 12 * (Math.floor(d / n) + o)) / 12),
    r = tr.pr[MU.bars % tr.pr.length],
    bd = (60 / tr.bpm) * 4;
  if (s == 0) {
    musTone(nf(r, 0), t, bd * 0.95, 'sine', 0.55);
    [0, 2, 4].forEach((i) => musTone(nf(r + i, 1), t, bd, 'triangle', 0.12, 1400));
  }
  if (tr.dr) {
    if (s % 4 == 0) musKick(t);
    if (s % 4 == 2) musHat(t);
  }
  const pat = [0, 2, 4, 2, 5, 4, 2, 1];
  if (s % 2 == 0 || tr.w == 'sawtooth')
    musTone(nf(r + pat[(s >> 1) % 8] + (s % 2 ? 2 : 0), 2), t, (60 / tr.bpm) * 0.9, tr.w, 0.09, 2600);
}
// Planifie les prochaines notes d'une piste synthétique.
function musSched() {
  const tr = MU.cur;
  if (!tr || !AX.c) return;
  while (MU.nx < AX.c.currentTime + 1.4) {
    musStep(tr, MU.step, MU.nx);
    MU.nx += 60 / tr.bpm / 4;
    MU.step++;
    if (MU.step >= 16) {
      MU.step = 0;
      MU.bars++;
      if (MU.bars >= tr.bars) {
        clearInterval(MU.tm);
        MU.tm = null;
        MU.tt = setTimeout(() => musNext(), Math.max(500, (MU.nx - AX.c.currentTime) * 1000));
        return;
      }
    }
  }
}
// Arrête la musique en cours.
function musStop(soft) {
  clearInterval(MU.tm);
  MU.tm = null;
  clearTimeout(MU.tt);
  if (MU.el) {
    try {
      MU.el.pause();
    } catch (e) {}
    MU.el = null;
  }
  if (MU.g && AX.c) {
    try {
      MU.g.gain.setTargetAtTime(0, AX.c.currentTime, 0.04);
    } catch (e) {}
  }
  if (!soft) MU.cur = null;
}
// Affiche la notification « En lecture » (titre et artiste) quand une piste démarre.
function musToast(tr) {
  if (!ST.mtn) return;
  ntf({ i: 'music', l: 'Now playing', t: tr.t, s: tr.a, tp: 'mu', d: 5200 });
}
// Lance une piste (fichier mp3 si elle a une adresse 'src'). Gère aussi le blocage du navigateur :
// tant que le joueur n'a pas cliqué, la lecture attend.
function musPlay(tr) {
  musStop(1);
  if (!tr) return;
  MU.cur = tr;
  if (tr.src) {
    try {
      const e = new Audio(tr.src);
      e.volume = Math.min(1, volA(ST.musv));
      e.onended = () => musNext();
      MU.el = e;
      e.play()
        .then(() => {
          if (MU.el === e) {
            MU.first = 0;
            musToast(tr);
            musUi();
          }
        })
        .catch(() => {
          if (MU.el === e) {
            MU.el = null;
            MU.cur = null;
            MU.kicked = 0;
            try {
              ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, musKickF, true));
            } catch (z) {}
            musUi();
          }
        });
    } catch (x) {}
  } else {
    if (!musCtx()) return;
    MU.step = 0;
    MU.bars = 0;
    MU.nx = AX.c.currentTime + 0.1;
    MU.tm = setInterval(musSched, 250);
    musSched();
  }
  if (!tr.src) musToast(tr);
  musUi();
}
// Vérifie toutes les 0,5 s que la musique joue bien et enchaîne si besoin.
function musTick() {
  if (!ST.mus || !MU.kicked) return;
  const pl = !!(MU.tm || MU.el || MU.tt);
  if (pl && MU.cur && !MU.fz && !musAllow(MU.cur)) musNext();
  else if (!pl && musEn().length) musNext();
}
setInterval(musTick, 500);
// Passe à la piste suivante (aléatoire ou dans l'ordre de la liste, selon le réglage).
function musNext() {
  if (!ST.mus) return;
  MU.fz = 0;
  // Au lancement : l’hymne passe en premier (forcé).
  const it = MU.first ? musIntro() : null;
  if (it && it.src) {
    MU.fz = 1;
    musPlay(it);
    return;
  }
  MU.first = 0;
  const L = musEn();
  if (!L.length) {
    musStop();
    musUi();
    return;
  }
  let p;
  if (ST.mshuf && L.length > 1) {
    do p = L[(Math.random() * L.length) | 0];
    while (p === MU.cur);
  } else {
    const i = L.indexOf(MU.cur);
    p = L[(i + 1) % L.length];
  }
  musPlay(p);
}
// Met à jour le texte « En lecture : … » dans les paramètres.
function musUi() {
  const e = document.getElementById('mnow');
  if (e) e.textContent = MU.cur ? MU.cur.t + ' · ' + MU.cur.a : 'No track playing';
}
// Réagit à un changement de réglage (musique activée, volume, aléatoire).
function musSync(k) {
  if (!ST.mus) {
    musStop();
    musUi();
    return;
  }
  if (k == 'musv') {
    volApply();
    return;
  }
  if (!MU.cur || !musAllow(MU.cur) || (!MU.tm && !MU.el)) musNext();
}
// Coche ou décoche une piste dans la liste des paramètres.
function musTog(id) {
  const d = ST.mdis || [],
    i = d.indexOf(id);
  if (i < 0) d.push(id);
  else d.splice(i, 1);
  ST.mdis = d;
  stSave();
  musSync('mdis');
  render();
}
// Enregistre le nouvel ordre des pistes choisi par le joueur.
function mSet(a) {
  ST.mord = a;
  stSave();
  render();
}
// Monte (-1) ou descend (+1) une piste d'un cran (boutons ▲ ▼).
function mMv(id, d) {
  const a = musOrd().map((x) => x.id),
    i = a.indexOf(id),
    j = i + d;
  if (j < 0 || j >= a.length) return;
  a.splice(i, 1);
  a.splice(j, 0, id);
  mSet(a);
}
// Piste actuellement glissée à la souris (réorganisation par glisser-déposer).
let MDR = null;
// Début du glisser d'une piste.
function mdS(e, id) {
  MDR = id;
  try {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', 'mus:' + id);
  } catch (_) {}
}
// Pendant le survol : affiche le trait qui montre où la piste va tomber.
function mdO(e, el) {
  if (!MDR) return;
  e.preventDefault();
  const r = el.getBoundingClientRect(),
    dn = e.clientY > r.top + r.height / 2;
  document.querySelectorAll('.mdv,.mdv2').forEach((x) => x.classList.remove('mdv', 'mdv2'));
  el.classList.add(dn ? 'mdv2' : 'mdv');
}
// Dépôt de la piste : calcule la nouvelle position et enregistre l'ordre.
function mdD(e, id) {
  if (!MDR) return;
  e.preventDefault();
  const el = e.currentTarget,
    r = el.getBoundingClientRect(),
    dn = e.clientY > r.top + r.height / 2,
    a = musOrd()
      .map((x) => x.id)
      .filter((x) => x != MDR);
  let k = a.indexOf(id);
  if (k < 0) k = a.length;
  a.splice(dn ? k + 1 : k, 0, MDR);
  MDR = null;
  mSet(a);
}
// Fin du glisser : nettoie les traits d'aide.
function mdE() {
  MDR = null;
  document.querySelectorAll('.mdv,.mdv2').forEach((x) => x.classList.remove('mdv', 'mdv2'));
}
// Choisit où une piste est jouée : partout, menus ou matchs.
function mWh(id, v) {
  ST.mwh = ST.mwh || {};
  ST.mwh[id] = v;
  stSave();
  musTick();
  render();
}
// Bouton « Lire » : joue la piste choisie tout de suite.
function mPlay(id) {
  const tr = MUS.find((x) => x.id == id);
  if (!tr) return;
  if ((ST.mdis || []).includes(id)) {
    ST.mdis = ST.mdis.filter((x) => x != id);
    stSave();
  }
  if (!ST.mus) {
    ST.mus = 1;
    stSave();
  }
  musPlay(tr);
  render();
}
// Construit la section « Musique » des paramètres (liste des pistes, case à cocher, ordre, bouton
// Lire).
function musSec() {
  const row = (x, i, A) =>
    `<div class="mrow${MU.cur === x ? ' on' : ''}" draggable="true" data-mid="${x.id}" ondragstart="mdS(event,'${x.id}')" ondragover="mdO(event,this)" ondragleave="this.classList.remove('mdv','mdv2')" ondrop="mdD(event,'${x.id}')" ondragend="mdE()"><span class="mgrip" title="Drag to reorder">≡</span><div class="mup"><button class="mar" ${i ? '' : 'disabled'} title="Move up" onclick="mMv('${x.id}',-1)">▲</button><button class="mar" ${i < A.length - 1 ? '' : 'disabled'} title="Move down" onclick="mMv('${x.id}',1)">▼</button></div><div class="gtkc" onclick="musTog('${x.id}')"><u class="gtkb${(ST.mdis || []).includes(x.id) ? '' : ' on'}"></u><div class="gtkt"><b>${x.t}</b><em>${x.a}</em></div></div><select class="mwh" title="Where to play this track" onchange="mWh('${x.id}',this.value)">${[
      ['both', 'Everywhere'],
      ['menu', 'Menus'],
      ['match', 'Matches'],
    ]
      .map(([v, n]) => `<option value="${v}" ${musWh(x) == v ? 'selected' : ''}>${n}</option>`)
      .join('')}</select><button onclick="mPlay('${x.id}')">Play</button></div>`;
  return (
    stSw('mus', 'Music on', 'Plays the ticked tracks below one after another.') +
    volSlider('musv', 'Music volume') +
    stSw(
      'mtn',
      'Track notification',
      'Shows the title and artist at the bottom right whenever the track changes.',
    ) +
    stSw('mshuf', 'Shuffle', 'Otherwise, tracks play in list order.') +
    `<div class="mu" style="margin:8px 0 4px">Now playing: <b id="mnow">${MU.cur ? MU.cur.t + ' · ' + MU.cur.a : 'No track playing'}</b></div><div class="mlist">${((A) => A.map((x, i) => row(x, i, A)).join(''))(musOrd().filter(musVis))}</div><div class="ctl" style="margin-top:6px"><button onclick="musNext()" ${ST.mus ? '' : 'disabled'}>Next track</button></div>`
  );
}
// Relance la musique après le premier clic du joueur (les navigateurs interdisent le son
// automatique).
function musKickF() {
  if (MU.kicked) return;
  MU.kicked = 1;
  ['pointerdown', 'keydown'].forEach((e) => document.removeEventListener(e, musKickF, true));
  if (ST.mus && !MU.cur) musNext();
}
try {
  ['pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, musKickF, true));
} catch (e) {}
try {
  setTimeout(() => {
    if (ST.mus && !MU.cur) musNext();
  }, 400);
} catch (e) {}
/* GFM Mises à jour : lit version.json (à côté de la page) pour prévenir le joueur. Ne recharge jamais tout seul. */

// ======================================================================
// ANNONCE DES MISES À JOUR (fichier version.json)
// ======================================================================
// État du système d'annonce de mise à jour.
const UPD = { j: null, off: 0, t: 0 };
// Transforme un numéro de version en liste de nombres pour pouvoir les comparer.
function updNum(v) {
  return String(v || '')
    .split('.')
    .map((x) => parseInt(x) || 0);
}
// Dit si la version a est plus récente que la version b.
function updNewer(a, b) {
  const x = updNum(a),
    y = updNum(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0;
  }
  return false;
}
// Vrai si un match est en cours (on ne propose jamais de recharger pendant un match).
function updInMatch() {
  try {
    return !!(V && V.m && !V.m.done);
  } catch (e) {
    return false;
  }
}
// Met une date au format français (« 20 novembre à 08h00 »).
function updFmt(d) {
  try {
    return (
      d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) +
      ' à ' +
      d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h')
    );
  } catch (e) {
    return '';
  }
}
// Sauvegarde la partie puis recharge la page (bouton « Recharger »).
function updGo() {
  try {
    if (typeof save == 'function') save();
  } catch (e) {}
  try {
    stSave();
  } catch (e) {}
  location.reload();
}
// Masque le bandeau de mise à jour (bouton « Plus tard » / « OK »).
function updHide() {
  UPD.off = 1;
  updShow();
}
// Affiche ou retire le bandeau en haut à droite selon le contenu de version.json.
function updShow() {
  let el = document.getElementById('updb');
  const j = UPD.j;
  let h = '';
  if (j && !UPD.off) {
    if (j.version && updNewer(j.version, GV)) {
      h = updInMatch()
        ? ''
        : `<b>New version available</b><span>Version ${j.version} is live. Reload whenever you like: your game is saved.</span><div><button class="p" onclick="updGo()">Reload</button><button onclick="updHide()">Later</button></div>`;
    } else if (j.next && j.next.date) {
      const d = new Date(j.next.date);
      if (!isNaN(d) && d > new Date()) {
        h = `<b>Update scheduled</b><span>Version ${j.next.version || ''} arrives on ${updFmt(d)}.${j.next.msg ? ' ' + j.next.msg : ' Remember to finish your match first.'}</span><div><button onclick="updHide()">OK</button></div>`;
      }
    }
  }
  if (!h) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'updb';
    document.body.appendChild(el);
  }
  if (el.dataset.h !== h) {
    el.innerHTML = h;
    el.dataset.h = h;
  }
}
// Lit version.json (à côté de la page) pour savoir si une mise à jour est annoncée ou disponible.
// Appelée toutes les 5 minutes.
async function updCheck() {
  if (!/^https?:$/.test(location.protocol)) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    UPD.j = await r.json();
  } catch (e) {
    return;
  }
  updShow();
}
setTimeout(updCheck, 2500);
setInterval(updCheck, 300000);
setInterval(() => {
  if (UPD.j) updShow();
}, 3000);
// ======================================================================
// APPLICATION PC : MISE À JOUR AUTOMATIQUE (Tauri)
// ======================================================================
// Dans l'application Windows, vérifie au lancement s'il existe une version plus récente sur
// GitHub. Si oui, une fenêtre propose de l'installer ; l'application redémarre ensuite toute
// seule. Sans effet dans un navigateur (window.__TAURI__ n'existe pas).
const PCU = { u: null, st: 0, got: 0, tot: 0 };
// Numéro de l'installateur (1.51.1009) vers le numéro du jeu (1.51.1.9).
const pcuGv = (v) => {
  const p = String(v || '').split('.').map((x) => parseInt(x) || 0);
  return p.length == 3 ? `${p[0]}.${p[1]}.${Math.floor(p[2] / 1000)}.${p[2] % 1000}` : String(v || '');
};
async function pcUpd() {
  const T = window.__TAURI__;
  if (!T || !T.updater || typeof T.updater.check != 'function') return;
  try {
    const u = await T.updater.check();
    if (u) {
      PCU.u = u;
      pcuBox();
    }
  } catch (e) {}
}
// Fenêtre de mise à jour (st : 0 = proposition, 1 = téléchargement, 2 = installation, 3 = erreur).
function pcuBox() {
  let d = document.getElementById('pcu');
  if (!PCU.u) return d && d.remove();
  if (!d) {
    d = document.createElement('div');
    d.id = 'pcu';
    d.className = 'mo';
    d.style.cssText = 'align-items:center;justify-content:center;padding:12px;z-index:200';
    document.body.appendChild(d);
  }
  const v = pcuGv(PCU.u.version),
    pc = PCU.tot ? Math.min(100, Math.round((100 * PCU.got) / PCU.tot)) : 0;
  d.innerHTML =
    `<div class="card" role="dialog" aria-modal="true" aria-labelledby="pcut" style="max-width:440px;width:100%"><b id="pcut" style="font-size:18px">Update available</b>` +
    `<p>Version <b>${v}</b> of Galactik Manager is ready (you have ${GV}). Your saves are kept.</p>` +
    (PCU.st == 0
      ? `<div class="ctl"><button class="p" onclick="pcuGo()">Update now</button><button onclick="PCU.u=null;pcuBox()">Later</button></div>`
      : PCU.st == 1
        ? `<p class="mu">Downloading… ${pc} %</p><div style="height:8px;border-radius:4px;background:var(--bd);overflow:hidden"><div style="height:100%;width:${pc}%;background:var(--ac)"></div></div>`
        : PCU.st == 2
          ? `<p class="mu">Installing: the game will restart by itself.</p>`
          : `<p class="mu">The update failed. You can try again, or download the new version from the game’s GitHub page.</p><div class="ctl"><button class="p" onclick="pcuGo()">Try again</button><button onclick="PCU.u=null;pcuBox()">Close</button></div>`) +
    `</div>`;
}
// Télécharge et installe la mise à jour, puis relance le jeu.
async function pcuGo() {
  const T = window.__TAURI__;
  if (!PCU.u) return;
  // Sauvegarde automatique avant de quitter (hors match en cours).
  try {
    if (typeof autosave == 'function') autosave('quiet');
  } catch (e) {}
  PCU.st = 1;
  PCU.got = 0;
  PCU.tot = 0;
  pcuBox();
  try {
    await PCU.u.downloadAndInstall((ev) => {
      if (ev.event == 'Started') PCU.tot = (ev.data && ev.data.contentLength) || 0;
      else if (ev.event == 'Progress') PCU.got += (ev.data && ev.data.chunkLength) || 0;
      else if (ev.event == 'Finished') PCU.st = 2;
      pcuBox();
    });
    PCU.st = 2;
    pcuBox();
    if (T.process && T.process.relaunch) await T.process.relaunch();
  } catch (e) {
    PCU.st = 3;
    pcuBox();
  }
}
setTimeout(pcUpd, 4000);
/* ===== Notifications, titres, récompenses cachées, retraites (propres à chaque carrière) ===== */

// ======================================================================
// NOTIFICATIONS (TOASTS), TITRES, RÉCOMPENSES ET RETRAITES
// ======================================================================
// File d'attente des notifications à afficher (maximum 4 en attente).
const NQ = [];
let NQB = 0;
// Ajoute une notification dans la file. Format : {i: icône, l: étiquette, t: titre, s: sous-titre,
// d: durée en ms}.
function ntf(o) {
  try {
    if (!o || (o.tp == 'm' && ST.ntm === 0) || (o.tp == 'u' && ST.ntu === 0) || (o.tp == 'k' && ST.ntk === 0))
      return;
    if (V.tour != null) return; // pas de notifications pendant la visite guidée
    NQ.push(o);
    if (NQ.length > 4) NQ.splice(0, NQ.length - 4);
    if (!NQB) ntfNext();
  } catch (e) {}
}
// Affiche la notification suivante de la file, avec son animation d'entrée et de sortie.
function ntfNext() {
  const o = NQ.shift();
  if (!o) {
    NQB = 0;
    return;
  }
  NQB = 1;
  let e = document.getElementById('mtoast');
  if (!e) {
    e = document.createElement('div');
    e.id = 'mtoast';
    e.className = 'mtoast';
    document.body.appendChild(e);
  }
  e.classList.remove('on');
  e.dataset.tp = o.tp || 's'; // type de notification : sa couleur change (musique, mail, déblocage, manager, sauvegarde, système)
  e.innerHTML =
    '<span class="mto"><svg class="ic" aria-hidden="true"><use href="#i-' +
    (o.i || 'star') +
    '"/></svg></span><div><small></small><b></b><span></span></div>';
  e.querySelector('small').textContent = o.l || '';
  e.querySelector('b').textContent = o.t || '';
  e.querySelector(':scope>div>span').textContent = o.s || '';
  e.style.pointerEvents = o.go ? 'auto' : 'none';
  e.style.cursor = o.go ? 'pointer' : '';
  e.onclick = o.go
    ? () => {
        e.classList.remove('on');
        try {
          if (S) {
            V.menu = 0;
            V.stp = 0;
            V.sb = 0;
            V.tab = o.go;
            render();
          }
        } catch (x) {}
      }
    : null;
  void e.offsetWidth;
  e.classList.add('on');
  clearTimeout(e._t);
  e._t = setTimeout(() => {
    e.classList.remove('on');
    setTimeout(ntfNext, 450);
  }, o.d || 4200);
}
// Accès aux récompenses de la partie en cours (titres, décorations, ballons débloqués).
const RW = () => {
    S.rw = S.rw || { tt: [], ts: null, uk: {} };
    return S.rw;
  },
  unl = (id) => !!(S && S.rw && S.rw.uk && S.rw.uk[id]),
  YR = (s) => 2025 + (s || (S && S.season) || 1);
// Tables des titres de joueurs et d'équipe (noms, textes, conditions).
const PTN = {
    g: 'Top scorer',
    a: 'Top assister',
    sv: 'Best goalkeeper',
    mm: 'Player of the season',
    cs: 'Wall of the season',
    jn: 'Best young player',
  },
  PTL = { bt: 'Prolific scorer', pa: 'Elite playmaker', rm: 'Rampart', fd: 'Club loyalist' },
  CNM = { L: 'of the League', C: 'of the Cup' },
  TTN = {
    champ: 'League champions',
    cup: 'Cup winners',
    inv: 'Unbeaten season',
    att: 'Best attack',
    def: 'Best defence',
    dyn: 'Dynasty',
    ret: 'Rise from the ashes',
    cos: 'Cosmopolitan squad',
    cc: 'Clean sweep',
    fan: 'Fan no. 1',
    // Titres du jeu de cartes (Galactik Cartes)
    tc_strat: 'Galactic strategist',
    tc_maitre: 'Duel master',
    tc_remont: 'Comeback king',
    tc_boost: 'Booster master',
    tc_coll: 'Galactic archivist',
    tc_galax: 'Galactic collector',
    tc_panth: 'Pantheon keeper',
  },
  KDEC = [
    ['star', 'Stars', 'champ'],
    ['bolt', 'Lightning', 'att'],
    ['grad', 'Gradient', 'cup'],
    ['check', 'Checkerboard', 'inv'],
    ['wave', 'Waves', 'def'],
    ['dia', 'Diamonds', 'dyn'],
  ],
  RTP = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', ATT: 'Forward' },
  ttName = (x) =>
    x.k == 'cup'
      ? x.c == 'C'
        ? 'Galactik Cup winners'
        : 'League Cup winners'
      : TTN[x.k],
  ttYr = (x) => x.k != 'cc' && x.k != 'fan' && !/^tc_/.test(x.k),
  ttFull = (x) => ttName(x) + (ttYr(x) ? ' · ' + x.y : ''),
  ptFull = (x) =>
    PTN[x.k]
      ? PTN[x.k] +
        (x.k == 'mm' || x.k == 'cs' ? ' (' + (x.c == 'C' ? 'Cup' : 'League') + ')' : ' ' + (CNM[x.c] || '')) +
        ' · ' +
        x.y
      : PTL[x.k] || x.k;
// Débloque une récompense (titre, ballon, décoration…) et affiche une notification.
function unlock(id, label, ic) {
  const R = RW();
  if (R.uk[id]) return;
  R.uk[id] = YR();
  ntf({ i: ic || 'star', l: 'Unlocked', t: label, s: 'See the gallery', tp: 'u', go: 'gal', d: 5000 });
}
// Ajoute un titre d'équipe à la collection de la partie.
function addTt(k, c) {
  const R = RW(),
    y = YR(),
    x = { k, y, c: c || 'L' };
  if (R.tt.some((z) => z.k == k && z.c == x.c && (!ttYr(z) || z.y == y))) return;
  R.tt.push(x);
  ntf({ i: 'trophy', l: 'Title unlocked', t: ttFull(x), s: 'See the gallery', tp: 'u', go: 'gal', d: 5000 });
  const d = KDEC.find((z) => z[2] == k);
  if (d) unlock('kd_' + d[0], 'Kit decoration: ' + d[1], 'star');
  const bl = BALLS.find((z) => z[0] == k && k != 'cl' && k != 'win' && k != 'adx');
  if (bl) unlock('bl_' + bl[0], 'Ball: ' + bl[1], 'ball');
  if (k == 'champ') unlock('bl_lw', 'Ball: League winner', 'ball');
  if (k == 'cup') unlock('bl_cw', 'Ball: Cup winner', 'ball');
}
// Après un match : vérifie si une récompense doit être débloquée (première victoire, carton
// plein…).
function rwMatch(g, c, o) {
  if (g > c) unlock('bl_win', 'Ball: First win', 'ball');
  if (g > c)
    [
      ['Wambas', 'wam'],
      ['Rykers', 'ryk'],
      ['Shadows', 'sh2'],
      ['Lightnings', 'x_lt'],
      ['Xenons', 'x_xe'],
      ['Elektras', 'x_el'],
      ['Cyclopes', 'x_cy'],
      ['Vortex', 'x_kd'],
      ['Technodroids', 'x_te'],
      ['Comet', 'x_vg'],
    ].forEach(([n, k]) => {
      if (o == n || me().name == n) unlock('bl_' + k, 'Ball: ' + (BALLS.find((z) => z[0] == k) || [])[1], 'ball');
    });
  if (g - c >= 5) addTt('cc', 'L');
}
let _sc = 0,
  _st = 0;
// Gestion du clic sur le bandeau d'actualités (en bas de l'écran).
function sbeClk() {
  clearTimeout(_st);
  _sc++;
  _st = setTimeout(() => (_sc = 0), 1800);
  if (_sc >= 7) {
    _sc = 0;
    try {
      addTt('fan', 'L');
      save();
    } catch (e) {}
  }
}
// Fin de saison : attribue les titres aux joueurs (meilleur buteur, meilleur passeur…) selon leurs
// statistiques.
function rwSeason(teams, K, mine, cx, X) {
  const y = YR(),
    ps = [];
  teams.forEach((t) => (t.sq || []).filter(Boolean).forEach((p) => ps.push([p, t])));
  const give = (p, t, k, c) => {
      p.tt = p.tt || [];
      if (PTN[k] ? 0 : p.tt.some((z) => z.k == k)) return;
      p.tt.push({ k, y, c });
      if (t === mine)
        ntf({
          i: 'trophy',
          l: 'Title for ' + p.n,
          t: ptFull({ k, y, c }),
          s: 'View profile',
          tp: 'u',
          d: 4800,
        });
    },
    val = (p, k) => {
      const o = p.ss || {};
      return k == 'g'
        ? p.g || 0
        : k == 'jn'
          ? (p.age || 30) <= 21
            ? (p.g || 0) + (o.a || 0)
            : 0
          : k == 'sv'
            ? p.p == 'GK'
              ? o.sv || 0
              : 0
            : k == 'cs'
              ? p.p == 'GK' || p.p == 'DEF'
                ? o.cs || 0
                : 0
              : o[k] || 0;
    },
    mn = { g: 3, a: 3, sv: 5, mm: 2, cs: 2, jn: 2 };
  Object.keys(PTN).forEach((k) => {
    let b = null,
      v = 0;
    ps.forEach(([p, t]) => {
      const x = val(p, k);
      if (x > v) {
        v = x;
        b = [p, t];
      }
    });
    if (b && v >= mn[k]) give(b[0], b[1], k, cx);
  });
  ps.forEach(([p, t]) => {
    const cr = p.cr || {},
      o = p.ss || {};
    if (t === mine) p.ys = (p.ys || 0) + 1;
    const g = (cr.g || 0) + (p.g || 0),
      a = (cr.a || 0) + (o.a || 0),
      cs = (cr.cs || 0) + (o.cs || 0);
    if (g >= 50) give(p, t, 'bt', cx);
    if (a >= 50) give(p, t, 'pa', cx);
    if (cs >= 30 && (p.p == 'GK' || p.p == 'DEF')) give(p, t, 'rm', cx);
    if (t === mine && (p.ys || 0) >= 5) give(p, t, 'fd', cx);
  });
  if (mine) {
    const T = mine,
      se = K.se[K.se.length - 1] || {},
      ix = teams.indexOf(T);
    if (cx == 'L' || cx == 'D') {
      const DV = teams.filter((x) => !x.nat && dvOf(x) == dvOf(T)); // les titres se jouent dans sa division
      if (se.rk == 1) {
        addTt('champ', 'L');
        tbPay('the league');
      }
      if ((T.l || 0) == 0 && (T.pl || 0) >= 8) addTt('inv', 'L');
      const mg = Math.max(...DV.map((t) => t.gf || 0)),
        ma = Math.min(...DV.map((t) => (t.ga == null ? 999 : t.ga)));
      if (mg > 0 && (T.gf || 0) == mg) addTt('att', 'L');
      if ((T.pl || 0) > 0 && (T.ga || 0) == ma) addTt('def', 'L');
      const L3 = K.se.slice(-3);
      if (L3.length == 3 && L3.every((z) => z.rk == 1)) addTt('dyn', 'L');
      const pv = K.se[K.se.length - 2];
      if (pv && pv.rk >= Math.ceil(DV.length * 0.6) && se.rk && se.rk <= 3) addTt('ret', 'L');
      const pl = new Set(T.sq.map((p) => planet(p.og || T.name)));
      if (pl.size >= 7) addTt('cos', 'L');
    }
    if (X && X.cup && X.cup.champ === ix && ix >= 0) {
      addTt('cup', cx == 'C' ? 'C' : 'L');
      if (cx == 'C') tbPay('the Cup');
    }
  }
}
/* --- Retraites --- */
// Prénoms utilisés pour les cérémonies de retraite.
const rtNames = [
  ['Kael', 'Nyra', 'Zane', 'Orin', 'Juno', 'Rex', 'Mira', 'Tovi'],
  ['Voss', 'Korr', 'Nyx', 'Reyes', 'Storm', 'Fenn', 'Kell', 'Doyle'],
];
// Remplace un joueur retraité par un jeune talent.
function rtYoung(t, old) {
  const U = new Set(S.teams.flatMap((x) => x.sq.map((p) => p.n))),
    r = Math.random;
  return {
    ...nomNG(planet(t.name), U),
    p: old.p,
    o: Math.max(45, Math.min(70, old.o - 8)),
    e: 100,
    f: (30 + r() * 50) | 0,
    g: 0,
    age: 19 + ((r() * 3) | 0),
    ct: 2 + ((r() * 3) | 0),
    mp: 0,
    pt: Math.min(88, old.o + 4),
    og: t.name,
  };
}
// Prépare la fiche de retraite d'un joueur.
function rtOne(t, p, mine) {
  const cr = p.cr || {},
    r = {
      n: p.n,
      p: p.p,
      o: p.o,
      age: p.age,
      y: YR(),
      g: cr.g || 0,
      a: cr.a || 0,
      ys: p.ys || 0,
      tt: (p.tt || []).slice(),
      num: pnum(t, p),
      nk: numKey(),
      st: 'pending',
    };
  rmP(t, p);
  if (mine) {
    S.ret = S.ret || [];
    S.ret.push(r);
    mail(
      'Retirement of ' + p.n,
      p.n + ' (' + p.age + ') is ending his career. The club is organising a farewell.' + (typeof hofOk == 'function' && hofOk(r) ? ' He enters the club\'s Hall of Fame (Gallery).' : ''),
    );
    unlock('bl_adx', 'Ball: Farewell', 'ball');
  } else {
    t.sq.push(rtYoung(t, p));
    try {
      autoLU(t);
    } catch (e) {}
    if (p.o >= 75)
      mail('Retirement: ' + p.n, p.n + ' (' + t.name + ') hangs up his boots at ' + p.age + ' yrs.');
  }
}
// Fait partir à la retraite les joueurs âgés d'une équipe en fin de saison.
function rtTeam(t, ti) {
  if (!S || t.nat || ti == null) return;
  const mine = t === me(),
    out = t.sq.filter((p) => p.lastY && !p.ln);
  out.forEach((p) => rtOne(t, p, mine));
  const nx = t.sq.filter(
    (p) =>
      !p.lastY &&
      !p.ln &&
      (p.age || 0) >= 34 &&
      (Math.random() < Math.min(0.85, ((p.age || 0) - 33) * 0.22) || (p.age || 0) >= 39),
  );
  nx.forEach((p) => {
    p.lastY = 1;
    if (mine)
      mail(
        'Final season for ' + p.n,
        p.n +
          ' announces that the new season will be his last. Prepare his successor and organise a fine farewell.',
      );
  });
  if (mine && out.length && sqN(t) < 10)
    mail(
      'Small squad',
      'Retirements leave the squad with ' + t.sq.length + ' players: think about signing new ones.',
    );
}
// Fenêtre de cérémonie d'adieu d'un joueur retraité de ton club.
function fwBox() {
  try {
    if (!S || !S.ret || V.menu || V.stp || V.mc || V.ed || (V.m && !V.m.done)) return '';
    const r = S.ret.find((x) => x.st == 'pending');
    if (!r) return '';
    const t = me(),
      k = kitOf(t),
      C = (S.coaches || []).length,
      full = C >= 3;
    return `<div class="mo"><div class="card fwc"><div class="mu" style="text-transform:uppercase;letter-spacing:.14em">Farewell ceremony</div><h1 style="margin:4px 0 8px">${r.n}</h1><div>${jersey(k, r.num, r.n, 120)}</div><div class="mu" style="margin:6px 0">${RTP[r.p] || r.p} · ${r.age} years old · rating ${r.o}${r.ys ? ' · ' + r.ys + ' season' + (r.ys > 1 ? 's' : '') + ' at the club' : ''}</div><div>${r.g} goal${r.g > 1 ? 's' : ''} · ${r.a} assist${r.a > 1 ? 's' : ''} assist${r.a > 1 ? 's' : ''}</div>${
      r.tt.length
        ? `<div style="margin:8px 0">` +
          r.tt
            .slice()
            .reverse()
            .slice(0, 5)
            .map((x) => `<div class="mu">★ ${ptFull(x)}</div>`)
            .join('') +
          `</div>`
        : ''
    }${typeof hofOk == 'function' && hofOk(r) ? '<div style="margin:8px 0;font-weight:700">⭐ He enters the club\'s Hall of Fame: find him in the Gallery.</div>' : ''}<p style="margin:10px 0">The stadium rises to salute one last time ${r.n}. ${full ? 'Your staff already has 3 coaches: he can\'t stay.' : 'Do you want to keep him at the club as a coach?'}</p>${
      full
        ? ''
        : `<div class="ctl" style="justify-content:center">${Object.keys(NS)
            .map((q) => `<button class="p" onclick="fwDo('${q}')">${NS[q][0]} +1</button>`)
            .join(
              '',
            )}</div><div class="mu" style="font-size:12px">Each coach raises the chosen area by one level (3 coaches max, 12 k per match each).</div>`
    }<div class="ctl" style="justify-content:center;margin-top:10px"><button onclick="fwDo('go')">Let him go</button></div></div></div>`;
  } catch (e) {
    return '';
  }
}
// Action choisie pendant la cérémonie d'adieu (garder le joueur comme coach, etc.).
function fwDo(k) {
  const r = (S.ret || []).find((x) => x.st == 'pending');
  if (!r) return;
  if (k == 'go' || (S.coaches || []).length >= 3) {
    r.st = 'left';
    const ai = S.teams.map((t, i) => i).filter((i) => i != S.t),
      tn = S.teams[ai[(Math.random() * ai.length) | 0]].name;
    r.to = tn;
    mail('Career change for ' + r.n, r.n + ' becomes coach of ' + tn + '. Thanks for everything.');
  } else {
    S.coaches = S.coaches || [];
    S.coaches.push({ n: r.n, p: r.p, k, y: YR() });
    r.st = 'kept';
    r.k = k;
    mail(
      'A new coach',
      'Former ' +
        (RTP[r.p] || 'player').toLowerCase() +
        ' of the club, ' +
        r.n +
        ' joins the staff: ' +
        NS[k][0] +
        ' +1 level.',
    );
  }
  save();
  render();
}
// Retire un coach de l'effectif.
function coachOff(i) {
  const c = (S.coaches || [])[i];
  if (!c) return;
  S.coaches.splice(i, 1);
  const r = (S.ret || []).find((x) => x.n == c.n);
  if (r) r.st = 'left';
  mail('Coach released', c.n + ' leaves the staff.');
  save();
  render();
}
// Bonus de niveau de staff apporté par les coachs.
const stBonus = (k) => (S && S.coaches ? S.coaches.filter((c) => c.k == k).length : 0),
  stL = (k) => (S.staff[k] || 0) + stBonus(k);
// Affiche la carte « Coachs » (anciens joueurs devenus coachs).
function coachCard() {
  const C = S.coaches || [];
  return `<h2>Coaches</h2><div class="card">${C.length ? C.map((c, i) => `<div class="row"><span class="nm">${c.n} <span class="mu">former ${(RTP[c.p] || 'player').toLowerCase()} · ${NS[c.k][0]} +1</span></span><button onclick="coachOff(${i})">Release</button></div>`).join('') : '<div class="mu">No coach. Players who retire can stay at the club as coaches: +1 level in one staff area (3 coaches max, 12 k per match each).</div>'}</div>`;
}
/* --- Titres d'équipe, fiche joueur, galerie --- */
// Fenêtre de choix du titre d'équipe affiché sous le nom du club.
function ttBox() {
  try {
    if (!V.ttl || !S) return '';
    const R = RW();
    return `<div class="mo" onclick="V.ttl=0;render()"><div class="card" style="max-width:420px;width:100%" onclick="event.stopPropagation()"><b style="font-size:18px">Club title</b><div class="mu" style="margin:2px 0 8px">Shown under your club's name. Titles are earned by playing.</div><div class="ctl" style="flex-direction:column;align-items:stretch"><button class="${R.ts == null ? 'p' : ''}" onclick="R_ts(null)">No title</button>${R.tt.map((x, i) => `<button class="${R.ts === i ? 'p' : ''}" onclick="R_ts(${i})">${ttFull(x)}</button>`).join('')}</div><div class="ctl" style="margin-top:10px"><button onclick="V.ttl=0;render()">Close</button></div></div></div>`;
  } catch (e) {
    return '';
  }
}
// Choisit le titre d'équipe affiché.
function R_ts(i) {
  RW().ts = i;
  V.ttl = 0;
  save();
  render();
}
// Texte du titre d'équipe actuellement choisi.
const tsTxt = () => {
  const R = S.rw;
  if (!R || !R.tt.length) return '';
  const x = R.tt[R.ts];
  return `<small class="sbtt" role="button" tabindex="0" title="Choose the displayed title" onclick="V.ttl=1;render()">${x ? ttFull(x) : 'Choose a title'}</small>`;
};
// Section « Titres » de la fiche d'un joueur.
function ptSec(p) {
  if (!p.tt || !p.tt.length) return '';
  return (
    '<h2>Titles</h2>' +
    p.tt
      .slice()
      .reverse()
      .slice(0, 8)
      .map((x) => `<div class="mu" style="color:inherit">★ ${ptFull(x)}</div>`)
      .join('')
  );
}
// Conditions pour obtenir les titres (affichées dans les bulles au survol de la Galerie).
const TTH = {
    champ: 'Finish the season as League champions.',
    cup: 'Win a cup (Galactik Cup or League Cup).',
    inv: 'Finish a League season without a single defeat.',
    att: 'Have the best attack in the League at the end of the season.',
    def: 'Have the best defence in the League at the end of the season.',
    dyn: 'Be League champions three seasons in a row.',
    ret: 'Climb back up the table after a bad season.',
    cos: 'Field players from 7 different planets in the squad.',
    cc: 'Win a match by 5 goals or more.',
    fan: 'A secret to discover.',
    tc_strat: 'Galactik Cards: win 25 duels.',
    tc_maitre: 'Galactik Cards: win 50 duels.',
    tc_remont: 'Galactik Cards: win a duel after trailing by 2 goals.',
    tc_boost: 'Galactik Cards: open 50 boosters.',
    tc_coll: 'Galactik Cards: own 100 different cards.',
    tc_galax: 'Galactik Cards: own every booster card.',
    tc_panth: 'Galactik Cards: collect every Legend card.',
  },
  PTH = {
    g: 'Be the top scorer of the season (at least 3 goals).',
    a: 'Be the top assister of the season (at least 3 assists).',
    sv: 'Make the most saves of the season among goalkeepers (at least 5).',
    mm: 'Be player of the match most often this season (at least twice).',
    cs: 'Be the goalkeeper or defender with the most clean sheets (at least 2).',
    jn: 'Be the player aged 21 or under with the most goals and assists (at least 2).',
    bt: 'Score 50 goals with the same player over his career.',
    pa: 'Make 50 assists with the same player over his career.',
    rm: 'Goalkeeper or defender: keep 30 clean sheets.',
    fd: 'Stay at least 5 seasons at your club.',
  },
  // Entoure un élément d'une bulle explicative au survol (ou au toucher).
  gtw = (h, t) => `<span class="gtw" tabindex="0">${h}<span class="tip">${t}</span></span>`;
// Page « Galerie » : titres, décorations de maillot et ballons à collectionner (les éléments non
// débloqués restent en « ? ? ? »).
// Galerie : identifiant d'une section, et lien d'un compteur du haut vers sa section (défilement + surbrillance).
const gsId = (h) => h.normalize('NFD').replace(/[^a-zA-Z]+/g, '-').toLowerCase(),
  gsGo = (h) => `role="button" tabindex="0" title="Go to section" onclick="gsJump('${gsId(h)}')" onkeydown="if(event.key=='Enter')this.click()"`;
function gsJump(id) {
  const e = document.getElementById('gs-' + id);
  if (!e) return;
  e.scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.querySelectorAll('.gsfl').forEach((x) => x.classList.remove('gsfl'));
  void e.offsetWidth;
  e.classList.add('gsfl');
}
function galView() {
  const R = RW(),
    t = me(),
    kk = kitOf(t),
    card = (h, b) => `<div class="card"><b>${h}</b><div style="margin-top:6px">${b}</div></div>`,
    // Tuile de succès : obtenu (doré) ou verrouillé, avec description, détail et pastilles de récompense.
    tile = (ok, ic, name, desc, sub, pills, on) =>
      `<div class="gai${ok ? ' ok' : ''}${on ? ' clk' : ''}"${on ? ` onclick="${on}" role="button" tabindex="0"` : ''}><div class="gaic">${ok ? ic : '🔒'}</div><div class="gaib"><b>${name}</b>${desc ? `<small>${desc}</small>` : ''}${sub || ''}</div>${pills ? `<span class="garw">${pills}</span>` : ''}</div>`,
    okl = (x) => `<small class="gagot">${x}</small>`,
    bar = (a, b) => `<span class="gabar"><i style="width:${Math.min(100, Math.round((a / Math.max(1, b)) * 100))}%"></i></span><span class="ganum">${Math.min(a, b)} / ${b}</span>`,
    sec = (h, n, body, extra) => `<div class="card gsec" id="gs-${gsId(h)}"><div class="gsh"><b>${h}</b>${n ? `<span class="gsn">${n}</span>` : ''}</div>${extra || ''}<div class="gag">${body}</div></div>`;
  const kinds = Object.keys(TTN).filter((k) => !/^tc_/.test(k)),
    tck = Object.keys(TTN).filter((k) => /^tc_/.test(k)),
    own = [
      ...t.sq.map((p) => [p.n, p.tt || []]),
      ...(S.ret || []).map((r) => [r.n + ' (retired)', r.tt || []]),
    ].filter(([n, a]) => a.length);
  const pk = [...Object.keys(PTN), ...Object.keys(PTL)];
  // Titres du club
  const ttT = (k) => {
    const g = R.tt.filter((x) => x.k == k),
      sec0 = k == 'fan' && !g.length;
    return tile(
      g.length,
      '🏆',
      sec0 ? '? ? ?' : g.length ? ttName(g[g.length - 1]) : TTN[k],
      TTH[k],
      g.length ? okl('Earned' + (ttYr(g[0]) ? ' · ' + g.map((x) => x.y).join(', ') : '')) : '',
      g.length > 1 ? `<span>×${g.length}</span>` : '',
    );
  };
  const nTcS = tck.filter((k) => R.tt.some((x) => x.k == k)).length,
    nClub = kinds.filter((k) => R.tt.some((x) => x.k == k)).length,
    nTc = tck.filter((k) => R.tt.some((x) => x.k == k)).length;
  // Titres des joueurs
  const ptT = (k) => {
    const hs = own.filter(([n, a]) => a.some((x) => x.k == k)).map(([n, a]) => n + (PTN[k] ? ' (' + a.filter((x) => x.k == k).map((x) => x.y).join(', ') + ')' : ''));
    return tile(hs.length, '🎖️', PTN[k] || PTL[k], PTH[k], hs.length ? okl(hs.join(' · ')) : '');
  };
  const nPt = pk.filter((k) => own.some(([n, a]) => a.some((x) => x.k == k))).length;
  // Succès de carrière
  const A = S.ach || {},
    achK = Object.keys(ACH),
    nAch = achK.filter((k) => A[k]).length;
  // Décorations de maillot et musiques
  const dec = KDEC.map((d) =>
      tile(
        unl('kd_' + d[0]),
        `<span class="gajs">${jersey({ ...kk, p: d[0] }, null, '', 40)}</span>`,
        d[1],
        `Earn the title “${TTN[d[2]]}”.`,
        unl('kd_' + d[0]) ? okl('Tap to use this pattern') : '',
        '',
        unl('kd_' + d[0]) ? `setKit('p','${d[0]}')` : '',
      ),
    ).join(''),
    musL = MUS.filter((x) => x.lk),
    mus = musL.map((x) => (unl(x.lk) ? tile(1, '🎵', x.t, x.a, okl('Unlocked')) : tile(0, '', '? ? ?', 'A secret to discover.'))).join('');
  return (
    `<div class="glw"><h1>Gallery</h1><div class="mu" style="margin-bottom:8px">Your rewards for this career. They reset with a new career.</div>` +
    `<div class="gstat"><div ${gsGo('Club titles')}><b>${nClub} / ${kinds.length}</b>club titles</div><div ${gsGo('Player titles')}><b>${nPt} / ${pk.length}</b>player titles</div><div ${gsGo('Career achievements')}><b>${nAch} / ${achK.length}</b>career achievements</div>${tcgOn() ? tcgGalStat(nTcS, tck.length) : ''}${typeof dcGalStat == 'function' ? dcGalStat() : ''}${typeof hofGalStat == 'function' ? hofGalStat() : ''}<div ${gsGo('Kit decorations')}><b>${KDEC.filter((d) => unl('kd_' + d[0])).length} / ${KDEC.length}</b>kit decorations</div>${musL.length ? `<div ${gsGo('Bonus music')}><b>${musL.filter((x) => unl(x.lk)).length} / ${musL.length}</b>musiques bonus</div>` : ''}<div ${gsGo('ballons')}><b>${ballStat().join(' / ')}</b>ballons</div></div>` +
    `<div class="gl1">` +
    sec('Club titles', `${nClub} / ${kinds.length}`, kinds.map(ttT).join(''), R.tt.length ? `<div style="margin:2px 0 8px"><button onclick="V.ttl=1;render()">Choose the displayed title</button></div>` : '') +
    sec('Player titles', `${nPt} / ${pk.length}`, pk.map(ptT).join('')) +
    sec('Career achievements', `${nAch} / ${achK.length}`, achK.map((k) => tile(A[k], '🏆', ACH[k], '', A[k] ? okl('Earned') : '')).join('')) +
    (tcgOn() || R.tt.some((x) => /^tc_/.test(x.k)) ? tcgGalView(tile, okl, bar, sec, tck, nTc) : '') +
    (typeof dcGal == 'function' ? dcGal(tile, okl, sec) : '') +
    (typeof hofGal == 'function' ? hofGal(sec) : '') +
    sec('Kit decorations', `${KDEC.filter((d) => unl('kd_' + d[0])).length} / ${KDEC.length}`, dec) +
    (mus ? sec('Bonus music', '', mus) : '') +
    `</div><div class="gl" style="margin-top:10px">` +
    ballsCard() +
    ((S.ret || []).length
      ? card(
          'Former players',
          S.ret
            .map(
              (r) =>
                `<div class="row"><span class="nm">${r.n} <span class="mu">${RTP[r.p] || r.p} · retired ${r.y}</span></span><span class="mu">${r.st == 'kept' ? 'Coach · ' + NS[r.k][0] : r.st == 'left' ? 'Coach at ' + (r.to || 'away') : 'Farewell pending'}</span></div>`,
            )
            .join(''),
        )
      : '') +
    '</div></div>'
  );
}// Le brassard est mémorisé PAR ÉQUIPE (p.cpt = {nom d'équipe: 1}) : en mode « Les deux », le même joueur est dans le
// club et dans la sélection, chacun a son propre capitaine. (p.cap = ancien format, toujours lu.)
const isCap = (p, t) => !!p && !!t && (p.cap === t.name || !!(p.cpt && p.cpt[t.name]));
const putCap = (p, t) => {
  p.cpt = p.cpt || {};
  p.cpt[t.name] = 1;
};
const clrCap = (p, t) => {
  if (p.cap === t.name) p.cap = 0;
  if (p.cpt) delete p.cpt[t.name];
};
// Score qui sert à choisir automatiquement le capitaine (âge, note, expérience, blessures).
function capSc(p) {
  return (p.age || 26) * 1.2 + p.o * 0.6 + (p.mp || 0) * 0.05 - (p.inj || p.sus ? 30 : 0);
}
// Renvoie le capitaine d'une équipe (le choix du joueur, ou un capitaine par défaut).
function capOf(t) {
  try {
    let c = t.sq.find((p) => isCap(p, t));
    if (c) return c;
    const gone = !!t.hc;
    c = t.sq.slice().sort((a, b) => capSc(b) - capSc(a))[0];
    if (!c) return null;
    t.sq.forEach((p) => clrCap(p, t));
    putCap(c, t);
    t.hc = 1;
    t.capT = gone ? t.pl || 0 : -9;
    if (gone && t == me()) {
      mail(
        'The captain has left the club',
        'He is no longer in the squad: ' +
          c.n +
          ' is made captain by default. The dressing room is a little shaken (-3 morale).',
      );
      t.sq.forEach((p) => (p.mo = Math.max(0, (p.mo ?? 60) - 3)));
    }
    return c;
  } catch (e) {
    return null;
  }
}
// Calcule le « niveau de leadership » du capitaine (il grandit avec l'ancienneté).
function capL(t, c) {
  const a = Math.min(1, 0.5 + 0.5 * (((t.pl || 0) - (t.capT ?? -9)) / 3));
  return { l: Math.max(0.6, Math.min(2, 0.8 + ((c.age || 26) - 22) * 0.05 + (c.mp || 0) / 200)), a };
}
// Renvoie le capitaine qui porte le brassard sur le terrain : le capitaine désigné s'il est apte et
// titulaire ; sinon (remplaçant, blessé, suspendu) le titulaire le plus expérimenté prend le brassard.
function capOn(t) {
  const c = capOf(t);
  if (!c) return null;
  if (!c.inj && !c.sus && t.lu.includes(t.sq.indexOf(c))) return c;
  const ex = (p) => (p.mp || 0) + (p.age || 26) * 0.5 + p.o * 0.1;
  return (
    t.lu
      .map((i) => t.sq[i])
      .filter((p) => p && !p.inj && !p.sus)
      .sort((a, b) => ex(b) - ex(a))[0] || null
  );
}
// Quand le capitaine désigné passe remplaçant (changement manuel ou composition auto), il perd le
// brassard : le titulaire le plus expérimenté devient capitaine. Le joueur peut ensuite choisir
// lui-même un autre capitaine depuis la fiche d'un joueur. Retourne le nouveau capitaine (ou null).
function capSync(t) {
  try {
    const m = capOf(t);
    if (!m || t.lu.includes(t.sq.indexOf(m))) return null;
    const n = capOn(t);
    if (!n || n === m) return null;
    clrCap(m, t);
    putCap(n, t);
    t.hc = 1;
    t.capT = t.pl || 0;
    return n;
  } catch (e) {
    return null;
  }
}
// Capitaine suppléant : le joueur qui porte le brassard à la place du capitaine désigné (sinon null).
function capAct(t) {
  const m = capOf(t),
    on = capOn(t);
  return m && on && on !== m ? on : null;
}
// Multiplicateur de force d'équipe apporté par le capitaine (petit bonus).
function capF(t, x) {
  const c = capOn(t);
  if (!c) return 0.996;
  const k = capL(t, c);
  return (1 + 0.008 * k.l * k.a) * (x == c ? 1.004 : 1);
}
// Pendant un match : le capitaine aide l'équipe quand le score est serré ou que l'équipe est
// menée.
function capTick(M, sh) {
  try {
    M.t.forEach((t, i) => {
      if (M.min < 60 || M.sc[i] > M.sc[1 - i]) return;
      const c = capOn(t);
      if (!c) return;
      const k = capL(t, c),
        f = 1 + 0.015 * k.l * k.a;
      sh[i].mid *= f;
      sh[i].a *= f;
    });
  } catch (e) {}
}
// Fin de match : met à jour l'expérience du capitaine.
function capFin(t, g, c) {
  try {
    if (g < c) return;
    const x = capOn(t);
    if (!x) return;
    const k = capL(t, x);
    if (k.l * k.a >= 1)
      t.sq.forEach((p) => {
        p.mo = Math.min(100, (p.mo ?? 60) + 1);
      });
  } catch (e) {}
}
// Nomme un joueur capitaine (depuis sa fiche).
function setCap(i) {
  const t = me(),
    p = t.sq[i],
    o = capOf(t);
  if (!p || isCap(p, t)) return;
  if (o) {
    clrCap(o, t);
    o.mo = Math.max(0, (o.mo ?? 60) - 4);
  }
  putCap(p, t);
  t.hc = 1;
  t.capT = t.pl || 0;
  p.mo = Math.min(100, (p.mo ?? 60) + 3);
  ntf({
    i: 'star',
    l: 'Captain',
    t: p.n + ' wears the armband',
    s: 'He needs a few matches to settle in',
  });
  save();
  render();
}
// Petit badge « C » affiché sur les cartes du capitaine.
function capB(p) {
  try {
    if (isCap(p, me())) return '<span class="cpb" title="Capitaine">C</span>';
    return capAct(me()) === p ? '<span class="cpb" title="Stand-in captain: the appointed captain isn\'t playing">C</span>' : '';
  } catch (e) {
    return '';
  }
}
// Section « Capitaine » de la fiche d'un joueur.
function capSec(p, f) {
  try {
    if (f.k != 'sq') return '';
    const t = me(),
      is = isCap(p, t),
      k = is ? capL(t, p) : null,
      st = is
        ? k.a < 1
          ? 'He is still finding his feet (reduced effect for a few matches).'
          : 'He leads the dressing room.'
        : '';
    return (
      '<h2>Captain ' +
      hp('cap') +
      '</h2>' +
      (is
        ? '<div class="mu"><b>Captain</b> · Leadership ' +
          (k.l >= 1.5 ? '★★★' : k.l >= 1 ? '★★' : '★') +
          ' · ' +
          st +
          '</div>'
        : '<div class="ctl"><button onclick="setCap(' +
          f.i +
          ')">Make captain</button></div><div class="mu">Current captain: <b>' +
          ((capOf(t) || {}).n || '-') +
          '</b></div>')
    );
  } catch (e) {
    return '';
  }
}
/* ===== Ballons à collectionner ===== */

// ======================================================================
// BALLONS À COLLECTIONNER
// ======================================================================
// Liste des ballons : [identifiant, nom]. Chacun se débloque par une action en jeu.
const BALLS = [
    ['cl', 'Galactik Football · season 1'],
    ['win', 'Rocket\'s ball'],
    ['cc', 'All-Stars'],
    ['champ', 'The final'],
    ['cup', 'Galactik Football · season 2'],
    ['inv', 'Snow Kids'],
    ['att', 'Tigres Rouges'],
    ['def', 'Pirates'],
    ['dyn', 'Shadows (black)'],
    ['ret', 'Akillian'],
    ['cos', 'Paradisia'],
    ['fan', 'Beach'],
    ['adx', 'Training'],
    ['wam', 'Wambas'],
    ['ryk', 'Rykers'],
    ['sh2', 'Shadows (green)'],
    ['x_lt', 'Lightnings'],
    ['x_xe', 'Xenons'],
    ['x_el', 'Elektras'],
    ['x_cy', 'Cyclopes'],
    ['x_kd', 'Vortex'],
    ['x_te', 'Technodroids'],
    ['x_vg', 'Comet'],
    ['lw', 'League winner'],
    ['cw', 'Cup winner'],
  ],
  // Ballons d'équipe générés : [nom de l'équipe, code du logo, motif]. Les couleurs viennent des maillots.
  TBL = {
    x_lt: ['Lightnings', 'lt', 'v'],
    x_xe: ['Xenons', 'xe', 'h'],
    x_el: ['Elektras', 'el', 'd'],
    x_cy: ['Cyclopes', 'cy', 'r'],
    x_kd: ['Vortex', 'kd', 'v2'],
    x_te: ['Technodroids', 'te', 'h2'],
    x_vg: ['Comet', 'vg', 'd1'],
  },
  // Origine de chaque ballon dans l'univers de la série (affichée dans la galerie).
  BORI = {
    cl: 'The white ball of the matches at Genesis Stadium, in season 1.',
    win: 'Given to Rocket for his 16th birthday: white, with two orange stripes.',
    cc: 'Yellow and black, used only once for the great All-Star Match (5-1 win).',
    champ: 'Golden, decorated with hexagons and stars: reserved for the great Cup final, designed after a contest.',
    cup: 'White and light blue, the official ball of season 2 at Genesis Stadium.',
    inv: 'White with two blue stripes, with the Snow Kids crest in the centre.',
    att: 'Red and grey, with the Tigres Rouges crest in the centre.',
    def: 'Navy blue, with the Pirates crest in the centre.',
    dyn: 'Black with green stripes, with the Shadows crest in the centre.',
    ret: 'Orange with brown stripes: the one Thran modifies to measure shot speed.',
    cos: 'Turquoise and white: the ball of the tournament planned on Paradisia.',
    fan: 'A beach ball, light blue and blue: seen in an advert for sunglasses.',
    adx: 'Orange, brown stripes and a small green screen: the ball of improvised training sessions.',
    wam: 'Green, yellow and orange: the colours of planet Wamba, with the Wambas crest.',
    ryk: 'Bright yellow and grey: a world polluted by factory smoke, with the Rykers crest.',
    x_lt: 'In Lightnings colours, with the club crest in the centre.',
    x_xe: 'In Xenons colours, with the club crest in the centre.',
    x_el: 'In Elektras colours, with the club crest in the centre.',
    x_cy: 'In Cyclopes colours, with the club crest in the centre.',
    x_kd: 'In the club\'s colours, with its crest in the centre.',
    x_te: 'In Technodroids colours, with the club crest in the centre.',
    x_vg: 'In the club\'s colours, with its crest in the centre.',
    lw: 'The League winners\' ball: royal blue, golden laurel wreath.',
    cw: 'The Cup winners\' ball: golden, with the trophy in the centre.',
    sh2: 'The second version of the Shadows ball: green, black stripes, crest in the centre.',
  },
  BHINT = {
    cl: 'Starter ball',
    win: 'Win a match',
    cc: 'Win by 5 goals or more',
    champ: 'Become League champions',
    cup: 'Win a cup',
    inv: 'Finish a season unbeaten',
    att: 'Have the best attack',
    def: 'Have the best defence',
    dyn: 'Be champions 3 seasons in a row',
    ret: 'Climb back up the table after a bad season',
    cos: 'Field 7 planets in the squad',
    fan: 'A secret to discover',
    adx: 'Organise a player\'s farewell',
    wam: 'Beat the Wambas (or win a match with them)',
    ryk: 'Beat the Rykers (or win a match with them)',
    sh2: 'Beat the Shadows (or win a match with them)',
    x_lt: 'Beat the Lightnings (or win a match with them)',
    x_xe: 'Beat the Xenons (or win a match with them)',
    x_el: 'Beat the Elektras (or win a match with them)',
    x_cy: 'Beat the Cyclopes (or win a match with them)',
    x_kd: 'Beat Vortex (or win a match with them)',
    x_te: 'Beat the Technodroids (or win a match with them)',
    x_vg: 'Beat Comet (or win a match with them)',
    lw: 'Win the League',
    cw: 'Win the Cup',

  };
// Couleurs de chaque ballon (deux teintes).
const BCOL = {
  df: ['#ffffff', '#e4e9f3'],
  cl: ['#ffffff', '#d8dfec'],
  win: ['#ffffff', '#e6e9f2'],
  cc: ['#ffe45c', '#e0a800'],
  champ: ['#ffe58a', '#c58a12'],
  cup: ['#ffffff', '#bfe3ff'],
  inv: ['#ffffff', '#dbe8ff'],
  att: ['#ff6a5a', '#a3141c'],
  def: ['#3a5cc0', '#0d1a4a'],
  dyn: ['#3a3a44', '#0b0b10'],
  ret: ['#ffa04a', '#d9651a'],
  cos: ['#32cfc8', '#0d6b72'],
  fan: ['#9fe0ff', '#2f8fe0'],
  adx: ['#ffa04a', '#d9651a'],
  wam: ['#5fd16a', '#1d7a34'],
  ryk: ['#ffe14a', '#d9a400'],
  sh2: ['#3fcf6a', '#12683a'],
  nb: ['#b4ecff', '#3fa9e6'],
  nbw: ['#ffe28a', '#2a0f4a'],
  lw: ['#7ab0ff', '#1a3a9a'],
  cw: ['#ffe58a', '#d18a10'],
};
// Mémoire des images de ballon déjà dessinées (évite de les redessiner).
const BIM = {};
// Renvoie l'image d'un ballon (utilisée dans l'animation de match).
function ballImg(id) {
  if (!BIM[id]) {
    const im = new Image();
    im.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(ballSvg(id, 64).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    BIM[id] = im;
  }
  return BIM[id];
}
// Renvoie le ballon choisi par le joueur (« cl » = classique).
// Ballons supplémentaires, visibles seulement une fois leur condition remplie.
function hidBalls() {
  const o = [];
  try {
    if (NBU()) {
      o.push(['nb', NB, 'Night duel ball', 'Dark, crossed by glowing lines.']);
      if (unl('bl_nbw') || (S && S.ach && S.ach.nbm)) o.push(['nbw', 'Master of ' + NB, 'Win the tournament', 'Black and gold: the arena master\'s ball.']);
    }
    if (mkU()) {
      TBL.mkb = [MKD.n, 'mk', 'd', MKD.pal];
      o.push(['mkb', MKD.n, 'Mystery club ball', 'In the club\'s colours, with its crest in the centre.']);
    }
  } catch (e) {}
  o.forEach(([i, n, h, b]) => {
    BHINT[i] = h;
    BORI[i] = b;
  });
  return o;
}
// Ballon de l'équipe du joueur (parmi les ballons créés) ; '' si l'équipe n'en a pas.
const TEAMBALL = {
  'Snow Kids': 'inv',
  Shadows: 'dyn',
  'Team Paradisia': 'cos',
  Lightnings: 'x_lt',
  Wambas: 'wam',
  Rykers: 'ryk',
  Xenons: 'x_xe',
  'Tigres Rouges': 'att',
  Pirates: 'def',
  Elektras: 'x_el',
  Cyclopes: 'x_cy',
  Vortex: 'x_kd',
  Technodroids: 'x_te',
  Comet: 'x_vg',
};
function teamBall() {
  try {
    return TEAMBALL[me().name] || '';
  } catch (e) {
    return '';
  }
}
function ballSel() {
  try {
    const k = ST.bl;
    if (k == 'team') return teamBall();
    return k && (k == 'cl' || BALL_PREVIEW || hidBalls().some((z) => z[0] == k) || unl('bl_' + k)) ? k : '';
  } catch (e) {
    return '';
  }
}
// Choisit le ballon utilisé en match (depuis la Galerie).
// TEMPORAIRE : aperçu de tous les ballons de la galerie (mettre à 0 pour revenir au déblocage normal).
const BALL_PREVIEW = 0;
function selBall(id) {
  if (id && id != 'cl' && id != 'team' && !BALL_PREVIEW && !hidBalls().some((z) => z[0] == id) && !unl('bl_' + id)) return;
  ST.bl = id;
  stSave();
  render();
}
// Dessine un ballon en SVG (vectoriel) à la taille demandée.
// Couleurs (clair, foncé) d'un ballon : fixes, ou tirées des maillots pour les ballons d'équipe.
function ballCols(id) {
  const mixc = (h, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join(''),
    TB = TBL[id],
    PC = TB && (TB[3] || PAL[TB[0]]);
  return PC ? [mixc(PC[0], 0.35), PC[0]] : BCOL[id];
}
function ballSvg(id, s) {
  const TB = TBL[id],
    PC = TB && (TB[3] || PAL[TB[0]]),
    C = ballCols(id) || ['#fff', '#ccc'],
    u = 'bl' + id + s,
    star = (x, y, r, f) =>
      `<polygon fill="${f}" points="${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
        .map((i) => {
          const rr = i % 2 ? r * 0.45 : r,
            a = -Math.PI / 2 + (i * Math.PI) / 5;
          return (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1);
        })
        .join(' ')}"/>`;
  // Écusson de l'équipe au centre du ballon (image intégrée, pour fonctionner aussi en animation).
  const lgo = (k) =>
    typeof LGB != 'undefined' && LGB[k]
      ? `<circle cx="50" cy="50" r="21" fill="#fff" fill-opacity=".95" stroke="#0b1020" stroke-opacity=".35" stroke-width="1.6"/><image href="data:image/png;base64,${LGB[k]}" x="32" y="32" width="36" height="36" preserveAspectRatio="xMidYMid meet"/>`
      : '';
  const tp = (m, c) =>
    ({
      v: `<rect x="24" y="0" width="12" height="100" fill="${c}"/><rect x="64" y="0" width="12" height="100" fill="${c}"/>`,
      h: `<rect x="0" y="40" width="100" height="20" fill="${c}"/>`,
      d: `<polygon points="0,30 70,0 100,0 0,60" fill="${c}"/><polygon points="100,40 100,70 30,100 0,100" fill="${c}"/>`,
      r: `<circle cx="50" cy="50" r="36" fill="none" stroke="${c}" stroke-width="9"/>`,
      v2: `<rect x="14" y="0" width="8" height="100" fill="${c}"/><rect x="30" y="0" width="8" height="100" fill="${c}"/><rect x="62" y="0" width="8" height="100" fill="${c}"/><rect x="78" y="0" width="8" height="100" fill="${c}"/>`,
      h2: `<rect x="0" y="16" width="100" height="10" fill="${c}"/><rect x="0" y="74" width="100" height="10" fill="${c}"/>`,
      d1: `<polygon points="0,64 64,0 100,0 100,14 14,100 0,100" fill="${c}" opacity=".95"/>`,
    })[m] || '';
  const D = {
    nb: `<g stroke="#b85a00" stroke-width="1.2" stroke-linejoin="round"><path d="M6 66C0 50 10 44 12 30C20 38 24 46 22 56C28 50 30 44 30 36C38 46 40 62 32 74Z" fill="#ff7a12"/><path d="M94 66C100 50 90 44 88 30C80 38 76 46 78 56C72 50 70 44 70 36C62 46 60 62 68 74Z" fill="#ff7a12"/><path d="M26 98C14 84 20 70 30 60C30 68 36 70 38 62C42 52 40 42 36 34C50 40 58 54 56 66C60 62 62 58 62 52C72 62 76 80 66 98Z" fill="#ff8a1f"/></g><path d="M36 98C32 88 40 80 44 72C46 78 50 78 52 72C58 80 62 90 58 98Z" fill="#ffc83d"/><path d="M12 62C10 54 14 50 16 46C20 52 22 56 20 62Z" fill="#ffc83d"/><path d="M88 62C90 54 86 50 84 46C80 52 78 56 80 62Z" fill="#ffc83d"/>`,    nbw: `<ellipse cx="50" cy="50" rx="44" ry="14" fill="none" stroke="#ffd23f" stroke-width="2.6"/><ellipse cx="50" cy="50" rx="14" ry="44" fill="none" stroke="#ffd23f" stroke-width="2.6"/><polygon points="30,60 34,38 42,50 50,34 58,50 66,38 70,60" fill="#ffd23f" stroke="#7a4a0a" stroke-width="2" stroke-linejoin="round"/>`,
    lw: `<path d="M30 76C16 62 14 38 26 22M70 76C84 62 86 38 74 22" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>${[[20,60],[17,48],[19,36],[25,26],[80,60],[83,48],[81,36],[75,26]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" fill="#ffd23f" transform="rotate(${x < 50 ? -40 : 40} ${x} ${y})"/>`).join('')}${star(50, 50, 15, '#ffd23f')}`,
    cw: `<path d="M34 28H66V44C66 55 59 60 50 60C41 60 34 55 34 44Z" fill="#fff6c2" stroke="#8a5a0a" stroke-width="2.4"/><path d="M34 33H26C26 44 30 48 36 49M66 33H74C74 44 70 48 64 49" fill="none" stroke="#8a5a0a" stroke-width="2.4"/><rect x="46" y="60" width="8" height="10" fill="#fff6c2" stroke="#8a5a0a" stroke-width="2"/><rect x="36" y="70" width="28" height="7" rx="2" fill="#fff6c2" stroke="#8a5a0a" stroke-width="2"/>${star(50, 42, 6, '#d18a10')}`,
    cl: `<circle cx="50" cy="50" r="30" fill="none" stroke="#aab4c8" stroke-width="3"/><polygon points="61.3,56.5 50.0,63.0 38.7,56.5 38.7,43.5 50.0,37.0 61.3,43.5" fill="#e4e9f3" stroke="#aab4c8" stroke-width="2.4"/><circle cx="88.0" cy="50.0" r="3.2" fill="#aab4c8"/><circle cx="69.0" cy="82.9" r="3.2" fill="#aab4c8"/><circle cx="31.0" cy="82.9" r="3.2" fill="#aab4c8"/><circle cx="12.0" cy="50.0" r="3.2" fill="#aab4c8"/><circle cx="31.0" cy="17.1" r="3.2" fill="#aab4c8"/><circle cx="69.0" cy="17.1" r="3.2" fill="#aab4c8"/>`,
    win: `<path d="M0 34Q50 52 100 34L100 46Q50 64 0 46Z" fill="#ff8a1f"/><path d="M0 58Q50 76 100 58L100 70Q50 88 0 70Z" fill="#ff8a1f"/>`,
    cc: `<polygon fill="#16161c" points="50.0,7.0 51.9,11.5 56.7,11.8 53.0,15.0 54.1,19.7 50.0,17.1 45.9,19.7 47.0,15.0 43.3,11.8 48.1,11.5"/><polygon fill="#16161c" points="78.1,20.6 80.0,25.0 84.8,25.4 81.1,28.5 82.3,33.2 78.1,30.7 74.0,33.2 75.2,28.5 71.5,25.4 76.3,25.0"/><polygon fill="#16161c" points="85.1,51.0 86.9,55.5 91.8,55.8 88.1,59.0 89.2,63.7 85.1,61.2 81.0,63.7 82.1,59.0 78.4,55.8 83.2,55.5"/><polygon fill="#16161c" points="65.6,75.4 67.5,79.9 72.3,80.3 68.6,83.4 69.7,88.1 65.6,85.6 61.5,88.1 62.6,83.4 59.0,80.3 63.8,79.9"/><polygon fill="#16161c" points="34.4,75.4 36.2,79.9 41.0,80.3 37.4,83.4 38.5,88.1 34.4,85.6 30.3,88.1 31.4,83.4 27.7,80.3 32.5,79.9"/><polygon fill="#16161c" points="14.9,51.0 16.8,55.5 21.6,55.8 17.9,59.0 19.0,63.7 14.9,61.2 10.8,63.7 11.9,59.0 8.2,55.8 13.1,55.5"/><polygon fill="#16161c" points="21.9,20.6 23.7,25.0 28.5,25.4 24.8,28.5 26.0,33.2 21.9,30.7 17.7,33.2 18.9,28.5 15.2,25.4 20.0,25.0"/><circle cx="50" cy="50" r="16" fill="#16161c"/><polygon fill="#ffe45c" points="50.0,40.0 52.6,46.4 59.5,46.9 54.3,51.4 55.9,58.1 50.0,54.5 44.1,58.1 45.7,51.4 40.5,46.9 47.4,46.4"/>`,
    champ: `<polygon points="64.7,58.5 50.0,67.0 35.3,58.5 35.3,41.5 50.0,33.0 64.7,41.5" fill="none" stroke="#7a4a12" stroke-width="2.4"/><polygon fill="#fff" points="50.0,41.0 52.4,46.7 58.6,47.2 53.9,51.3 55.3,57.3 50.0,54.0 44.7,57.3 46.1,51.3 41.4,47.2 47.6,46.7"/><polygon points="31.5,35.5 22.0,41.0 12.5,35.5 12.5,24.5 22.0,19.0 31.5,24.5" fill="none" stroke="#7a4a12" stroke-width="2.4"/><polygon fill="#fff" points="22.0,25.0 23.3,28.2 26.8,28.5 24.1,30.7 24.9,34.0 22.0,32.2 19.1,34.0 19.9,30.7 17.2,28.5 20.7,28.2"/><polygon points="87.5,35.5 78.0,41.0 68.5,35.5 68.5,24.5 78.0,19.0 87.5,24.5" fill="none" stroke="#7a4a12" stroke-width="2.4"/><polygon fill="#fff" points="78.0,25.0 79.3,28.2 82.8,28.5 80.1,30.7 80.9,34.0 78.0,32.2 75.1,34.0 75.9,30.7 73.2,28.5 76.7,28.2"/><polygon points="31.5,77.5 22.0,83.0 12.5,77.5 12.5,66.5 22.0,61.0 31.5,66.5" fill="none" stroke="#7a4a12" stroke-width="2.4"/><polygon fill="#fff" points="22.0,67.0 23.3,70.2 26.8,70.5 24.1,72.7 24.9,76.0 22.0,74.2 19.1,76.0 19.9,72.7 17.2,70.5 20.7,70.2"/><polygon points="87.5,77.5 78.0,83.0 68.5,77.5 68.5,66.5 78.0,61.0 87.5,66.5" fill="none" stroke="#7a4a12" stroke-width="2.4"/><polygon fill="#fff" points="78.0,67.0 79.3,70.2 82.8,70.5 80.1,72.7 80.9,76.0 78.0,74.2 75.1,76.0 75.9,72.7 73.2,70.5 76.7,70.2"/>`,
    cup: `<circle cx="50" cy="50" r="32" fill="none" stroke="#5aaef0" stroke-width="3"/><circle cx="50" cy="50" r="22" fill="none" stroke="#9ccdf5" stroke-width="2.4"/><rect x="42" y="30" width="16" height="40" rx="4" fill="#5aaef0"/><rect x="30" y="42" width="40" height="16" rx="4" fill="#5aaef0"/>`,
    inv: `<rect x="26" y="0" width="12" height="100" fill="#2f6fe0"/><rect x="62" y="0" width="12" height="100" fill="#2f6fe0"/>${lgo('sk')}`,
    att: `<circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="3.5"/>${lgo('ti')}`,
    def: `<rect x="0" y="42" width="100" height="16" fill="#1d3a96"/>${lgo('pi')}`,
    dyn: `<rect x="22" y="0" width="12" height="100" fill="#2fb36b"/><rect x="66" y="0" width="12" height="100" fill="#2fb36b"/>${lgo('sh')}`,
    ret: `<rect x="0" y="42" width="100" height="14" fill="#6a3a14"/><rect x="42" y="0" width="14" height="100" fill="#6a3a14"/>`,
    cos: `<circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="3.5"/>${[[16,56],[76,56],[46,82],[30,20],[70,18]].map(([x, y]) => `<rect x="${x}" y="${y}" width="8" height="8" fill="#fff" transform="rotate(20 ${x + 4} ${y + 4})"/>`).join('')}${[[28,70],[66,72],[86,40],[14,38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#a8e6ff"/>`).join('')}${lgo('pa')}`,
    fan: `<path d="M0 22Q50 40 100 22L100 38Q50 56 0 38Z" fill="#e8f8ff" opacity=".9"/><path d="M0 62Q50 80 100 62L100 78Q50 96 0 78Z" fill="#1e63c0"/>`,
    wam: `<g fill="#ffb02e"><rect x="12" y="46" width="12" height="4" rx="1"/><rect x="16" y="42" width="4" height="12" rx="1"/><circle cx="82" cy="30" r="5"/><circle cx="82" cy="70" r="5"/><polygon points="14,80 24,72 24,88"/></g>${lgo('wa')}`,
    ryk: `<rect x="0" y="12" width="100" height="10" fill="#7a808c"/><rect x="0" y="78" width="100" height="10" fill="#7a808c"/>${lgo('ry')}`,
    sh2: `<rect x="0" y="22" width="100" height="12" fill="#14141a"/><rect x="0" y="66" width="100" height="12" fill="#14141a"/>${lgo('sh')}`,
    adx: `<rect x="0" y="42" width="100" height="14" fill="#6a3a14"/><rect x="42" y="0" width="14" height="100" fill="#6a3a14"/><rect x="38" y="38" width="24" height="18" rx="3" fill="#1d2a1d" stroke="#2fd16b" stroke-width="2"/><rect x="43" y="44" width="14" height="6" fill="#2fd16b"/>`,
  };
  return `<svg class="blsv" width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${u}g" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></radialGradient><clipPath id="${u}c"><circle cx="50" cy="50" r="46"/></clipPath></defs><circle cx="50" cy="50" r="46" fill="url(#${u}g)"/><g clip-path="url(#${u}c)">${TB ? tp(TB[2], PC ? PC[1] : '#fff') + lgo(TB[1]) : D[id] || ''}<ellipse cx="36" cy="26" rx="20" ry="11" fill="#fff" opacity=".28" transform="rotate(-30 36 26)"/></g><circle cx="50" cy="50" r="46" fill="none" stroke="#0b1020" stroke-opacity=".55" stroke-width="3"/></svg>`;
}
// Carte « Ballons à collectionner » de la Galerie.
// Ballons de la Galerie : nombre débloqué / nombre affiché (même liste que la section « Ballons à collectionner »).
function ballStat() {
  const hb = hidBalls(),
    own = teamBall(),
    L = BALLS.filter((z) => z[0] != own).map((z) => z[0]).concat(hb.map((z) => z[0])),
    ok = (id) => id == 'cl' || BALL_PREVIEW || hb.some((z) => z[0] == id) || unl('bl_' + id);
  return [L.filter(ok).length + 2, L.length + 2];
}
function ballsCard() {
  const cur = ST.bl || '',
    hb = hidBalls(),
    one = ([id, n]) => {
      const ok = id == 'cl' || BALL_PREVIEW || hb.some((z) => z[0] == id) || unl('bl_' + id);
      return ok
        ? gtw(`<div class="glk${cur == id ? ' bsel' : ''}" onclick="selBall('${id}')">${ballSvg(id, 52)}<span>${cur == id ? '✓ ' : ''}${n}</span></div>`, `<b>Unlocked</b>: ${BHINT[id] || ''}.<br><i>${BORI[id] || ''}</i>`)
        : gtw(`<div class="glk lk"><div style="width:52px;height:52px;display:flex;align-items:center;justify-content:center;font-size:24px">?</div><span>? ? ?</span></div>`, `<b>To unlock</b>: ${BHINT[id] || 'a secret to discover'}.`);
    },
    // Ordre : ballons des autres équipes (dans l'ordre de la Ligue), puis les ballons spéciaux.
    tIds = ['inv', 'dyn', 'sh2', 'cos', 'x_lt', 'wam', 'ryk', 'x_xe', 'att', 'def', 'x_el', 'x_cy', 'x_kd', 'x_te', 'x_vg'],
    own = teamBall(),
    gT = BALLS.filter((z) => tIds.includes(z[0]) && z[0] != own).sort((x, y) => tIds.indexOf(x[0]) - tIds.indexOf(y[0])),
    gS = BALLS.filter((z) => !tIds.includes(z[0])),
    hd = (t) => `<div class="mu" style="grid-column:1/-1;flex-basis:100%;width:100%;font-weight:700;margin-top:6px">${t}</div>`,
    bs = hd('Other teams') + gT.map(one).join('') + hd('Special balls') + gS.concat(hb.map((z) => [z[0], z[1]])).map(one).join(''),
    tb = teamBall(),
    eq = `<div class="glk${cur ? '' : ' bsel'}" onclick="selBall('')" title="The basic white ball. The colour of the team in possession shows around it.">${ballSvg('df', 52)}<span>${cur ? '' : '✓ '}Default ball</span></div><div class="glk${cur == 'team' ? ' bsel' : ''}" onclick="selBall('team')" title="Your team's ball, with its crest.">${ballSvg(tb || 'df', 52)}<span>${cur == 'team' ? '✓ ' : ''}Team ball</span></div>`;
  return `<div class="card gsec" id="gs-ballons" style="grid-column:1/-1"><b>Collectible balls</b><div class="mu" style="margin-top:4px">Tap an unlocked ball to use it in matches.</div>${BORI[cur == 'team' ? tb : cur] ? `<div class="mu" style="margin-top:4px"><b>${cur == 'team' ? 'Team ball' : (BALLS.find((z) => z[0] == cur) || [])[1]}</b> : ${BORI[cur == 'team' ? tb : cur]}</div>` : ''}<div style="margin-top:6px"><div class="gld bgd">${eq}${bs}</div></div></div>`;
}
// Prépare le moteur sonore (effets), si les sons sont activés.
function sfxInit() {
  try {
    if (!ST.snd) return;
    if (!AX.c) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      AX.c = new C();
      AX.m = AX.c.createGain();
      AX.m.connect(AX.c.destination);
    }
    AX.m.gain.value = volA(ST.vol) * 0.3;
    if (AX.c.state == 'suspended') AX.c.resume();
  } catch (e) {}
}
// Joue une note courte (base de tous les effets sonores).
function tone(f, t0, d, ty, g) {
  const c = AX.c,
    o = c.createOscillator(),
    e = c.createGain();
  o.type = ty || 'sine';
  o.frequency.value = f;
  e.gain.setValueAtTime(0, c.currentTime + t0);
  e.gain.linearRampToValueAtTime(g || 0.6, c.currentTime + t0 + 0.01);
  e.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t0 + d);
  o.connect(e);
  e.connect(AX.m);
  o.start(c.currentTime + t0);
  o.stop(c.currentTime + t0 + d + 0.02);
}
// Joue un effet nommé : 'ui' (clic), 'goal' (but), 'whistle' (sifflet)…
function sfx(k) {
  try {
    if (!ST.snd || !ST.vol) return;
    sfxInit();
    if (!AX.c) return;
    const grp = { ui: 'su', goal: 'sm', whistle: 'sm', mail: 'sn', test: 'su' }[k];
    if (grp && !ST[grp]) return;
    if (k == 'ui' || k == 'test') {
      tone(760, 0, 0.07, 'triangle', 0.5);
      if (k == 'test') {
        tone(1140, 0.09, 0.1, 'triangle', 0.5);
        tone(1520, 0.2, 0.14, 'triangle', 0.5);
      }
    } else if (k == 'goal') {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 'square', 0.25));
    } else if (k == 'whistle') {
      tone(2300, 0, 0.28, 'sine', 0.5);
      tone(2350, 0.32, 0.4, 'sine', 0.5);
    } else if (k == 'mail') {
      tone(880, 0, 0.12, 'sine', 0.5);
      tone(1175, 0.13, 0.2, 'sine', 0.5);
    }
  } catch (e) {}
}
// Mémorise le dernier moment où chaque son a été joué.
const stLast = {};
// Joue un son seulement si le précédent est assez ancien (évite la mitraille de sons).
function sfxD(k, ms) {
  const n = Date.now();
  if (stLast[k] && n - stLast[k] < ms) return;
  stLast[k] = n;
  sfx(k);
}
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest && e.target.closest('button,.si,.mr,.pc,.mf,.hp')) sfxD('ui', 60);
  },
  true,
);
document.addEventListener('keydown', (e) => {
  if (!ST.kb || !S || V.menu || V.ed || V.hv || V.stp || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName)) return;
  const k = e.key.toLowerCase();
  if (k == 'escape') {
    if (V.pf) {
      V.pf = null;
      render();
    } else if (V.sv) {
      V.sv = 0;
      render();
    }
    return;
  }
  if (k == ' ') {
    e.preventDefault();
    if (V.m && !V.m.done && V.tab == 'match') {
      V.iv ? stop() : loop();
      render();
    } else cont2();
    return;
  }
  const tb = { m: 'mail', t: 'tac', e: 'club', c: 'cal', p: 'set', f: 'fin', g: 'gest' }[k];
  if (tb) {
    go2(tb);
  }
});
// Fabrique un interrupteur (case à bascule) pour un réglage : k = nom du réglage, l = libellé, d =
// description.
const stSw = (k, l, d) =>
  `<label class="stl"><span><b>${l}</b>${d ? `<span class="mu">${d}</span>` : ''}</span><span class="sw"><input type="checkbox" ${ST[k] ? 'checked' : ''} onchange="setS('${k}',this.checked?1:0)"><i></i></span></label>`;
// Fabrique une liste déroulante pour un réglage.
const stSel = (k, l, o, d, num) =>
  `<label class="stl"><span><b>${l}</b>${d ? `<span class="mu">${d}</span>` : ''}</span><select onchange="setS('${k}',${num === 0 ? 'this.value' : '+this.value'})">${o.map(([v, n]) => `<option value="${v}" ${String(ST[k]) == String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;

// Langue du jeu (français ou anglais) : choisie dans Paramètres ou sur l'écran de départ, puis la page se recharge.
const LANG = () => (window.GFM_LANG == 'en' ? 'en' : 'fr');
const LANGOK = () => !!window.GFM_FILES; // faux dans la version PC (un seul fichier, langue figée)
function setLang(l) {
  try {
    if (S) autosave();
  } catch (e) {}
  try {
    localStorage.setItem('gm_lang', l == 'en' ? 'en' : 'fr');
  } catch (e) {}
  location.reload();
}
const stLang = () =>
  LANGOK()
    ? `<label class="stl"><span><b>🌐 Langue · Language</b><span class="mu">Français · English</span></span><select onchange="setLang(this.value)"><option value="fr" ${LANG() == 'fr' ? 'selected' : ''}>Français</option><option value="en" ${LANG() == 'en' ? 'selected' : ''}>English</option></select></label>`
    : '';
// ======================================================================
// ÉCRAN DES PARAMÈTRES
// ======================================================================
// Construit toute la page « Paramètres » (affichage, musique, notifications, sons, animation,
// difficulté…).
function setView() {
  // Paramètres en onglets : chaque section est rangée dans un onglet ; « Audio » et « Musique » sont
  // réunis dans « Audio et musique ». V.stt = onglet ouvert (le premier par défaut).
  // Onglets regroupés : « Audio » + « Musique » → « Audio et musique » ; « Animation des matchs » +
  // « Fonctionnement du jeu » → « Jeu ». Chaque partie garde son sous-titre dans l'onglet.
  const GRP = [
    { re: /^(Audio|Musique|Music)$/, i: '🔊', t: 'Audio and music' },
    { re: /^(Animation des matchs|Match animation|Fonctionnement du jeu|How the game works)$/, i: '⚽', t: 'Game' },
  ];
  const L = [],
    sec = (i, t, b) => {
      const g = GRP.find((x) => x.re.test(t));
      if (!g) {
        L.push({ i, t, b });
        return '';
      }
      const o = L.find((x) => x.g === g),
        sb = `<div class="stsub">${i} ${t}</div>` + b;
      // « Audio » passe en tête de son onglet, sans sous-titre (la musique suit avec le sien).
      const au = t == 'Audio';
      if (o) o.b = au ? b + o.b : o.b + sb;
      else L.push({ i: g.i, t: g.t, b: au ? b : sb, g });
      return '';
    };
  const out = setView0(sec);
  if (!L.some((x) => x.t == V.stt)) V.stt = L[0] && L[0].t;
  const cur = L.find((x) => x.t == V.stt) || L[0];
  const tabs = `<div class="sttb" role="tablist">${L.map(
      (x) =>
        `<button role="tab" aria-selected="${x === cur}" class="${x === cur ? 'on' : ''}" data-k="${x.t}" onclick="V.stt=this.dataset.k;render()">${x.i} ${x.t}</button>`,
    ).join('')}</div>`;
  return out.replace('<div class="stg">', `${tabs}<div class="stg sttp"><div class="card stc" data-fk="stt:${cur.t}"><h2>${cur.i} ${cur.t}</h2>${cur.b}</div>`);
}
function setView0(sec) {
  return (
    `<div class="stw">${V.stp ? '<div class="ctl"><button class="p" onclick="V.stp=0;render()">← Back</button></div>' : ''}<h1 style="margin:6px 0 10px">⚙️ Settings</h1><div class="mu" style="margin-bottom:8px">Settings are saved automatically on this device.</div><div class="stg">` +
    sec(
      '🖥️',
      'Display',
      stLang() +
      stSel(
        'zoom',
        'Text size',
        [
          [0, 'Normal'],
          [1, 'Large (115%)'],
          [2, 'Very large (130%)'],
        ],
        'Enlarges the text and the interface.',
      ) +
        stSw('hc', 'High contrast', 'Strengthens secondary text and borders.') +
        stSw('rm', 'Reduce animations', 'Removes scrolling and transitions.') +
        `<label class="stl"><span><b>Player display</b><span class="mu">Cards or list.</span></span><select onchange="V.vw=this.value;try{localStorage.setItem('gmvw',V.vw)}catch(e){}render()"><option value="c" ${V.vw != 'l' ? 'selected' : ''}>Cards</option><option value="l" ${V.vw == 'l' ? 'selected' : ''}>List</option></select></label><label class="stl"><span><b>Interface in club colours</b><span class="mu">Otherwise, default purple theme.</span></span><span class="sw"><input type="checkbox" ${V.nth ? '' : 'checked'} onchange="V.nth=!this.checked;render()"><i></i></span></label>` +
        stSw('hpb', '“?” help bubbles', 'Shows the small explanation bubbles.'),
    ) +
    sec('🎵', 'Music', musSec()) +
    sec(
      '✉',
      'Notifications',
      stSw('ntm', 'New mail', 'Alerts you when a message arrives in the inbox.') +
        stSw('crm', 'Match reports', 'After each match, the assistant coach sends a report by mail.') +
        stSw('ntu', 'Unlocks', 'Titles, decorations, tracks and other rewards.') +
        stSw('ntk', 'Manager skills', 'Alerts you when a skill point is available.') +
        stSw(
          'nta',
          'Autosave',
          'Shows a message every time the game autosaves.',
        ),
    ) +
    sec(
      '🔊',
      'Audio',
      stSw('snd', 'Sound on', 'Synthesised sounds for the interface and matches.') +
        volSlider('vol', 'Volume', 'onchange="sfx(\'test\')"') +
        stSw('su', 'Interface sounds', 'Clicks on buttons and menus.') +
        stSw('sm', 'Match sounds', 'Goals and whistles.') +
        stSw('sn', 'Notification sounds', 'New message in the inbox.') +
        `<div class="ctl" style="margin-top:6px"><button onclick="sfx('test')">▶ Test the sound</button></div>`,
    ) +
    sec(
      '⚽',
      'Match animation',
      stSw(
        'an',
        'New match animation',
        '2D pitch in the planet\'s colours, passes and shots true to the match log. Off: old simple pitch.',
      ) +
        stSw(
          'anfl',
          'Flux aura',
          'Halo in the team\'s colours around the player shooting with a Flux (shots on target only).',
        ) +
        stSw(
          'anamb',
          'Crowd atmosphere',
          'Stadium noise during the match (requires “Sound on” and a non-zero volume).',
        ) +
        stSel(
          'anp',
          'Match pace',
          [
            [0, 'Full match'],
            [1, 'Highlights only'],
          ],
          'Highlights only: phases without shots go by very fast.',
        ) +
        stSw(
          'anlite',
          'Lighter animations',
          'Fewer effects, lighter picture: for modest computers. Also reduces visual slow motion.',
        ),
    ) +
    sec(
      '🎮',
      'Controls',
      stSw('uxa', 'Interface animations', 'Visible feedback when an action succeeds, rolling budget, transitions, bounce at the bottom of the page. Off: the screen changes without animation.') +
      stSw(
        'kb',
        'Keyboard shortcuts',
        'Space: continue / pause · M: inbox · T: tactics · E: squad · C: calendar · F: finances · G: management · P: settings · Esc: close.',
      ) +
        stSw(
          'cf',
          'Confirm with two taps',
          'Purchases, sales and loans need a second tap to confirm.',
        ),
    ) +
    sec(
      '⚽',
      'How the game works',
      stSel(
        'sp',
        'Match speed',
        [
          [0, 'Slow'],
          [1, 'Normal'],
          [2, 'Fast'],
        ],
        'Display speed of the live match.',
      ) +
        stSw('ht', 'Pause at half-time', 'Stops the match so you can change your team.') +
        stSw(
          'as',
          'Autosave',
          'After each match, on returning to the menu, every 3 minutes if the game has changed, and when you leave the page.',
        ) +
        stSelV(
          'df',
          'Difficulty (new games)',
          [
            [0, 'Easy'],
            [1, 'Normal'],
            [2, 'Hard'],
          ],
          'Does not change the current game.',
          1,
        ) +
        stSwV('evt', 'Scenario events (new games)', 'Police, sabotage, etc.'),
    ) +
    sec(
      '📋',
      'Legal information',
      `<div class="mu" style="margin-bottom:6px">Unofficial fan project, free and non-profit, not affiliated with the rights holders of “Galactik Football”. No cookies, no account.</div><div class="ctl">${legLinks()}</div>`,
    ) +
    sec(
      '🗂️',
      'Data',
      `<div class="ctl"><button onclick="V.sv=1;V.sn='';V.stp=0;V.menu=0;render()">📂 Saves</button><button onclick="if(confirm('Reset all settings to default?'))stReset()">↺ Reset settings</button></div>`,
    ) +
    `</div><div class="ctl" style="margin-top:12px">${V.stp ? '<button class="p" onclick="V.stp=0;render()">← Back</button>' : ''}</div></div>`
  );
}

// Liste déroulante pour un réglage de la partie en cours.
const stSelV = (k, l, o, d) =>
  `<label class="stl"><span><b>${l}</b><span class="mu">${d}</span></span><select onchange="V.df=+this.value">${o.map(([v, n]) => `<option value="${v}" ${(V.df ?? 1) == v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
// Interrupteur pour un réglage de la partie en cours.
const stSwV = (k, l, d) =>
  `<label class="stl"><span><b>${l}</b><span class="mu">${d}</span></span><span class="sw"><input type="checkbox" ${V.evt !== 0 ? 'checked' : ''} onchange="V.evt=this.checked?1:0"><i></i></span></label>`;
// Choisit l'équipe « recommandée » aux nouveaux joueurs (celle dont le niveau est le plus proche
// de 13).
const recoT = () => {
  let b = 0;
  T.forEach((t, i) => {
    if (Math.abs(t[1] - 13) < Math.abs(T[b][1] - 13)) b = i;
  });
  return b;
};

// ======================================================================
// ICÔNES (remplacement des emojis par les icônes du jeu)
// ======================================================================
// Bibliothèque d'icônes dessinées en SVG. Pour ajouter une icône : ajouter un <symbol> ici et son
// emoji dans la table EMJ.
const SPR =
    '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs><linearGradient id="gy" gradientUnits="userSpaceOnUse" x1="2" y1="1" x2="22" y2="23"><stop offset="0" style="stop-color:var(--ac,#7c5cff)"/><stop offset="1" style="stop-color:var(--ac2,#e4338f)"/></linearGradient></defs><symbol id="i-home" viewBox="0 0 24 24"><path d="M12 2.5 1.5 12H5v9h5.5v-6h3v6H19v-9h3.5z"/></symbol><symbol id="i-dash" viewBox="0 0 24 24"><rect x="2.5" y="2.5" width="8.5" height="10.5" rx="2"/><rect x="13" y="2.5" width="8.5" height="6" rx="2"/><rect x="13" y="10.5" width="8.5" height="11" rx="2"/><rect x="2.5" y="15" width="8.5" height="6.5" rx="2"/></symbol><symbol id="i-mail" viewBox="0 0 24 24"><rect x="1.5" y="4.5" width="21" height="15" rx="3.5"/><path d="M3 7.5l9 6.5 9-6.5" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-clip" viewBox="0 0 24 24"><rect x="3.5" y="4" width="17" height="18" rx="3.5"/><rect x="8" y="1.5" width="8" height="4.5" rx="2"/><path d="M8 12h8M8 16h5" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-team" viewBox="0 0 24 24"><circle cx="9" cy="8" r="4.2"/><path d="M1 21.5c0-5 3.2-8 8-8s8 3 8 8z"/><circle cx="18" cy="9" r="3" opacity=".7"/><path d="M18.5 14c3 .3 4.8 2.600 4.800 7.500H19c0-3-.4-5.500-1.600-7.200z" opacity=".7"/></symbol><symbol id="i-cal" viewBox="0 0 24 24"><rect x="2.5" y="4.5" width="19" height="17.500" rx="3.5"/><rect x="6.500" y="1.500" width="3" height="5.500" rx="1.500"/><rect x="14.500" y="1.500" width="3" height="5.500" rx="1.500"/><path d="M2.500 10h19" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="6.500" y="13" width="3.500" height="3" rx=".8" fill="rgba(0,0,0,.42)"/><rect x="12.500" y="13" width="3.500" height="3" rx=".8" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-swap" viewBox="0 0 24 24"><path d="M2 7.500 7.500 2v3.500H21v4H7.500V13z"/><path d="M22 16.500 16.500 22v-3.500H3v-4h13.500V11z" opacity=".75"/></symbol><symbol id="i-person" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4.800"/><path d="M2.500 22c0-6 4-9.500 9.500-9.500S21.500 16 21.500 22z"/></symbol><symbol id="i-trophy" viewBox="0 0 24 24"><path d="M7 2.500h10v6.500a5 5 0 0 1-10 0z"/><path d="M2.500 4h4v2.200h-1.800c.2 1.800 1 2.800 2.300 3.300V12C4.200 11.400 2.500 8.800 2.500 4zM21.500 4h-4v2.200h1.800c-.2 1.800-1 2.800-2.300 3.300V12c2.800-.6 4.500-3.200 4.500-8z"/><rect x="10.500" y="14" width="3" height="4.500"/><rect x="6.500" y="18" width="11" height="3.500" rx="1.700"/></symbol><symbol id="i-stadium" viewBox="0 0 24 24"><path d="M1.500 10c0-3 4.500-5 10.500-5s10.500 2 10.500 5v8c0 1.500-4.500 3.500-10.500 3.500S1.500 19.500 1.500 18z"/><ellipse cx="12" cy="10.500" rx="6.500" ry="2.600" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M14.800 8.800c-.4-1.200-1.500-1.800-2.800-1.800-1.600 0-2.800.8-2.800 2.100 0 3 5.800 1.500 5.800 4.600 0 1.400-1.300 2.300-3 2.300-1.400 0-2.600-.7-3-2M12 5.500V7M12 17v1.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-ball" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500" style="fill:#f2f5fa"/><path d="M12 7.200l4 2.900-1.500 4.700h-5L8 10.100z" fill="rgba(0,0,0,.42)"/><path d="M12 7.200V2M16 10.100l5-1.600M14.500 14.800l3 4.200M9.500 14.800l-3 4.200M8 10.100 3 8.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M9 9.500a3 3 0 1 1 4.600 2.500c-1 .7-1.600 1.200-1.600 2.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="17.700" r="1.400" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-save" viewBox="0 0 24 24"><path d="M3.500 2.500h13l4 4v15h-17z"/><rect x="7" y="2.500" width="9" height="6" fill="rgba(0,0,0,.42)"/><rect x="7" y="13" width="10" height="8.500" rx="1.200" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 1.800l8.500 3.200v6.200c0 5.200-3.600 9.200-8.500 11-4.900-1.800-8.500-5.800-8.500-11V5z"/><path d="M8 11.800l2.800 2.800L16 9.200" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-bank" viewBox="0 0 24 24"><path d="M12 1.500 1.500 7.500v2.500h21V7.500z"/><rect x="3.500" y="11.500" width="3.500" height="7"/><rect x="10.250" y="11.500" width="3.500" height="7"/><rect x="17" y="11.500" width="3.500" height="7"/><rect x="1.500" y="19.800" width="21" height="3" rx="1.200"/></symbol><symbol id="i-textsz" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M2 21 9 3h2.200l7 18h-2.600l-1.500-4H6.100L4.600 21zM7 15h5.600L9.800 7.500z"/><path d="M19 8h3M20.500 6.500v3" stroke="rgba(0,0,0,.42)" stroke-width="0" /></symbol><symbol id="i-contrast" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M12 1.500a10.500 10.500 0 0 0 0 21z" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-search" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M10 2.500a7.500 7.500 0 1 0 4.500 13.500l5.200 5.200 2-2-5.200-5.200A7.500 7.500 0 0 0 10 2.500zm0 2.600a4.900 4.900 0 1 1 0 9.800 4.900 4.900 0 0 1 0-9.800z"/></symbol><symbol id="i-import" viewBox="0 0 24 24"><path d="M9.800 2h4.400v7.200h4L12 16 5.800 9.200h4z"/><path d="M2.500 14.500h3.200v4.800h12.600v-4.800h3.200v8H2.500z"/></symbol><symbol id="i-plus" viewBox="0 0 24 24"><path d="M9.800 2.500h4.400v7.300h7.300v4.400h-7.300v7.300H9.800v-7.300H2.500V9.800h7.300z"/></symbol><symbol id="i-play" viewBox="0 0 24 24"><path d="M5.500 2.500 21 12 5.500 21.500z"/></symbol><symbol id="i-ff" viewBox="0 0 24 24"><path d="M1.500 4 11.500 12 1.500 20zM12 4 22.500 12 12 20z"/></symbol><symbol id="i-pause" viewBox="0 0 24 24"><rect x="4.500" y="3" width="5.500" height="18" rx="1.800"/><rect x="14" y="3" width="5.500" height="18" rx="1.800"/></symbol><symbol id="i-rocket" viewBox="0 0 24 24"><path d="M12 1.500c4.200 2.200 6.300 6.200 6.300 11.500l-3 3.200H8.700L5.700 13C5.700 7.700 7.800 3.700 12 1.500z"/><circle cx="12" cy="9.500" r="2.200" fill="rgba(0,0,0,.42)"/><path d="M5.700 13.500 2 18l4.500-1zM18.300 13.500 22 18l-4.500-1zM9.800 18h4.400L12 22.500z" opacity=".8"/></symbol><symbol id="i-fluid" viewBox="0 0 24 24"><path d="M12 2.500a9.500 9.500 0 1 0 9.500 9.500h-3.200A6.300 6.300 0 1 1 12 5.700z"/><path d="M12 8a4 4 0 1 0 4 4h-2.300A1.700 1.700 0 1 1 12 10.300z" opacity=".7"/></symbol><symbol id="i-star" viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.600 7.200.9-5.300 4.900 1.400 7.100L12 17.800l-6.400 3.500 1.400-7.100L1.700 9.300l7.200-.9z"/></symbol><symbol id="i-band" viewBox="0 0 24 24"><g transform="rotate(-45 12 12)"><rect x="0.500" y="7.500" width="23" height="9" rx="4.500"/><rect x="8" y="7.500" width="8" height="9" fill="rgba(255,255,255,.45)"/><circle cx="11" cy="10.500" r=".9" fill="rgba(0,0,0,.42)"/><circle cx="13" cy="13.500" r=".9" fill="rgba(0,0,0,.42)"/></g></symbol><symbol id="i-flame" viewBox="0 0 24 24"><path d="M12 1.500c1 4.200 6.500 6.300 6.500 12.300a6.500 6.500 0 0 1-13 0c0-3.200 1.800-4.500 3.300-7.300 1 1 1.400 2.200 1.200 3.600 2-1.800 2.200-5.200 2-8.600z"/></symbol><symbol id="i-footr" viewBox="0 0 24 24"><path d="M5 3h6v8c0 1 .6 1.600 1.500 2l6.500 3c1.500.7 2.500 2 2.500 3.500V21H3V5c0-1.100.8-2 2-2z"/></symbol><symbol id="i-footl" viewBox="0 0 24 24"><g transform="translate(24 0) scale(-1 1)"><path d="M5 3h6v8c0 1 .6 1.600 1.500 2l6.500 3c1.500.7 2.500 2 2.500 3.500V21H3V5c0-1.100.8-2 2-2z"/></g></symbol><symbol id="i-music" viewBox="0 0 24 24"><path d="M9 3v12.500A3.500 3.500 0 1 0 11 18.500V8l8-2v7.500A3.500 3.500 0 1 0 21 16.500V2z"/></symbol><symbol id="i-film" viewBox="0 0 24 24"><rect x="2.500" y="9" width="19" height="12.500" rx="2.500"/><path d="M2.500 4.500 19 2l1.300 4.200L3.800 8.800z"/></symbol><symbol id="i-loan" viewBox="0 0 24 24"><path d="M3.500 12A8.500 8.500 0 0 1 18 6l2.500-2.500v7.500h-7.500l2.700-2.700A5.300 5.300 0 0 0 6.700 12z"/><path d="M20.500 12A8.500 8.500 0 0 1 6 18l-2.500 2.500V13H11l-2.700 2.700A5.300 5.300 0 0 0 17.300 12z" opacity=".75"/></symbol><symbol id="i-dna" viewBox="0 0 24 24"><path d="M6 2h3c0 5 9 6 9 11.500V22h-3c0-5.500-9-6-9-11.500zM18 2h-3c0 5-9 6-9 11.500V22h3c0-5.500 9-6 9-11.500z" fill-rule="evenodd" opacity=".95"/></symbol><symbol id="i-gear" viewBox="0 0 24 24"><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(0 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(45 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(90 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(135 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(180 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(225 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(270 12 12)"/><rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(315 12 12)"/><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13.500 1.500 4 14h6.200l-1.200 8.500L20 10h-6.200z"/></symbol><symbol id="i-sparkle" viewBox="0 0 24 24"><path d="M12 1.500c.8 5.500 3.800 8.500 10.500 10.500-6.700 2-9.700 5-10.500 10.500C11.200 17 8.200 14 1.500 12 8.200 10 11.200 7 12 1.500z"/></symbol><symbol id="i-orbit" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.800"/><path class="s" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M20.500 6.500C23 9 20 15.500 12 19.500 5 23 0.800 21 3.500 17.500"/><ellipse cx="12" cy="12" rx="11" ry="4.200" transform="rotate(-28 12 12)" class="s" stroke-width="1.700"/></symbol><symbol id="i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M7 12.500l3.500 3.500 6.500-7" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-cross" viewBox="0 0 24 24"><path d="M4.500 2.500 12 10l7.500-7.500 2 2L14 12l7.500 7.500-2 2L12 14l-7.500 7.500-2-2L10 12 2.500 4.500z"/></symbol><symbol id="i-trash" viewBox="0 0 24 24"><path d="M9 2h6l1 2h5v2.500H3V4h5z"/><path d="M4.800 8h14.400l-1 13.500H5.800z"/><path d="M10 11.500v7M14 11.500v7" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-folder" viewBox="0 0 24 24"><path d="M2 5.500A2.500 2.500 0 0 1 4.500 3h5l2.500 3h7.500A2.500 2.500 0 0 1 22 8.500v10a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 18.500z"/></symbol><symbol id="i-lock" viewBox="0 0 24 24"><rect x="4" y="10.500" width="16" height="11.500" rx="3"/><path d="M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3" class="s" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="16" r="1.800" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-warn" viewBox="0 0 24 24"><path d="M12 2.200 22.800 21H1.200z" stroke-linejoin="round"/><path d="M12 9v5.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="17.600" r="1.400" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-down" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="4.500"/><path d="M6 8l4.500 4.500 3-3 4.500 5.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-build" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20.500" rx="2.500"/><rect x="7.5" y="5.5" width="3" height="3" rx=".7" fill="rgba(0,0,0,.42)"/><rect x="7.5" y="10.5" width="3" height="3" rx=".7" fill="rgba(0,0,0,.42)"/><rect x="7.5" y="15.5" width="3" height="3" rx=".7" fill="rgba(0,0,0,.42)"/><rect x="13.5" y="5.5" width="3" height="3" rx=".7" fill="rgba(0,0,0,.42)"/><rect x="13.5" y="10.5" width="3" height="3" rx=".7" fill="rgba(0,0,0,.42)"/><rect x="13.5" y="15.5" width="3" height="3" rx=".7" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-mega" viewBox="0 0 24 24"><path d="M2.500 9.500v5.500h4l9 5.500V4L6.500 9.500z"/><path class="s" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M18.500 8.500c2.200 2.200 2.200 5.800 0 8"/></symbol><symbol id="i-case" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14.500" rx="3"/><path d="M8.500 7V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2" class="s" stroke-width="2"/><path d="M2 13h20" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-siren" viewBox="0 0 24 24"><path d="M5.500 18A6.500 6.500 0 0 1 18.500 18z"/><rect x="3.500" y="18" width="17" height="3.500" rx="1.400"/><path class="s" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 1.500v3M3.800 5.200l2 2M20.200 5.200l-2 2"/></symbol><symbol id="i-cross2" viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/></symbol><symbol id="i-news" viewBox="0 0 24 24"><rect x="2.500" y="3.500" width="19" height="17" rx="3"/><path d="M6.500 8.500h11M6.500 12.500h11M6.500 16.500h6.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-undo" viewBox="0 0 24 24"><path d="M9.500 4.500 2.500 11l7 6.500v-4c5.500 0 9 1.300 11.500 6 0-7-3.800-12.500-11.500-12.500z"/></symbol><symbol id="i-smile" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5"/><circle cx="8.3" cy="10" r="1.4" fill="rgba(0,0,0,.42)"/><circle cx="15.7" cy="10" r="1.4" fill="rgba(0,0,0,.42)"/><path d="M7.500 14.500c1 2.800 3 4 4.500 4s3.500-1.200 4.500-4" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-ok" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5"/><circle cx="8.3" cy="10" r="1.4" fill="rgba(0,0,0,.42)"/><circle cx="15.7" cy="10" r="1.4" fill="rgba(0,0,0,.42)"/><path d="M8 15.500c1.200 1.600 2.600 2.200 4 2.200s2.800-.6 4-2.200" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-meh" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5"/><circle cx="8.3" cy="10" r="1.4" fill="rgba(0,0,0,.42)"/><circle cx="15.7" cy="10" r="1.4" fill="rgba(0,0,0,.42)"/><path d="M8 16.200h8" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-angry" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M6.500 7.200l4 2M17.500 7.200l-4 2" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.600" cy="11" r="1.300" fill="rgba(0,0,0,.42)"/><circle cx="15.400" cy="11" r="1.300" fill="rgba(0,0,0,.42)"/><path d="M8 17c1-1.500 2.300-2.200 4-2.200s3 .7 4 2.200" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-sick" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M6.800 9.500l3 1.200-3 1.200M17.200 9.500l-3 1.200 3 1.200" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.500 16.200c1-1 1.800-1 2.800 0s1.800 1 2.800 0 1.800-1 2.800 0" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-snow" viewBox="0 0 24 24"><path class="s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 1.800v20.400M3.200 6.900l17.600 10.200M3.200 17.100 20.800 6.900M8.800 3.800 12 6l3.200-2.200M8.800 20.200 12 18l3.200 2.200"/></symbol><symbol id="i-moon" viewBox="0 0 24 24"><path d="M20.500 14.800A9.500 9.500 0 0 1 9.200 3.500 9.500 9.500 0 1 0 20.500 14.800z"/></symbol><symbol id="i-robot" viewBox="0 0 24 24"><rect x="3.500" y="7.500" width="17" height="13.500" rx="4.500"/><rect x="11" y="3" width="2" height="4.500"/><circle cx="12" cy="2.800" r="1.700"/><circle cx="8.500" cy="13" r="2" fill="rgba(0,0,0,.42)"/><circle cx="15.500" cy="13" r="2" fill="rgba(0,0,0,.42)"/><path d="M9 18h6" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-palm" viewBox="0 0 24 24"><path d="M11 22.500c0-6.500 1-10 2.200-13.500h1.200c-1.100 3.500-1.800 7-1.800 13.500z"/><path d="M12.800 9C8.800 4.500 4.500 5 2 8.500c3-1 6 0 10.800.5zM12.800 9c0-5.500 4-7.700 8.500-6.500-3.200 1-5.500 3.200-6.500 7zM12.800 9c4-3 8.500-1.500 10 3-3-1.500-6-1.300-9.500.2zM12.800 9c-3.500 1.500-5 5-4 8.500 1.200-3.500 2.700-5.800 5-7.300z"/></symbol><symbol id="i-rock" viewBox="0 0 24 24"><path d="M2.500 18.500 6.800 8l5.200-4.500 6.500 3 3 8.500-4.300 5.500H6.500z"/><path d="M7 9.500l5 3 6-5M12 12.500v7.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-alien" viewBox="0 0 24 24"><path d="M12 2c5.500 0 9.500 4.200 9.500 9.500 0 5.500-4.200 10.500-9.500 10.500S2.500 17 2.500 11.500C2.500 6.200 6.500 2 12 2z"/><ellipse cx="8" cy="11" rx="2.600" ry="1.500" transform="rotate(20 8 11)" fill="rgba(0,0,0,.42)"/><ellipse cx="16" cy="11" rx="2.600" ry="1.500" transform="rotate(-20 16 11)" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-tiger" viewBox="0 0 24 24"><path d="M2.500 3 8 6.200h8L21.500 3v9.500c0 5.500-4 9.500-9.500 9.500S2.500 18 2.500 12.500z"/><path d="M12 7v3M7 8.500l1.500 2M17 8.500l-1.500 2" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.300" cy="13" r="1.500" fill="rgba(0,0,0,.42)"/><circle cx="15.700" cy="13" r="1.500" fill="rgba(0,0,0,.42)"/><path d="M10 17.500c1 .8 3 .8 4 0" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-skull" viewBox="0 0 24 24"><path d="M12 1.800a9.500 9.500 0 0 0-5.500 17.200v2.700h11V19A9.500 9.500 0 0 0 12 1.800z"/><circle cx="8.500" cy="11.500" r="2.400" fill="rgba(0,0,0,.42)"/><circle cx="15.500" cy="11.500" r="2.400" fill="rgba(0,0,0,.42)"/><path d="M10 17.500v2.500M14 17.500v2.500" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-battery" viewBox="0 0 24 24"><rect x="1.500" y="6.500" width="18.500" height="11" rx="3"/><rect x="20.800" y="9.800" width="2" height="4.400" rx="1"/><path d="M12 8.200 8.300 12.500h3l-.8 3.500 3.700-4.500h-3z" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-eye" viewBox="0 0 24 24"><path d="M0.800 12C3.800 6 7.800 3.800 12 3.800s8.200 2.200 11.200 8.200c-3 6-7 8.200-11.200 8.200S3.800 18 0.800 12z"/><circle cx="12" cy="12" r="4.400" fill="rgba(0,0,0,.42)"/><circle cx="13.200" cy="10.800" r="1.400" fill="#fff"/></symbol><symbol id="i-comet" viewBox="0 0 24 24"><circle cx="16.500" cy="7.500" r="5.500"/><path d="M12.500 10.500 1.800 17.800l4-.8-.9 4.300z" opacity=".85"/><path d="M11.200 12.500 5 22l1-5z" opacity=".5"/></symbol><symbol id="i-cap" viewBox="0 0 24 24"><path d="M12 3 1 9l11 6 9-4.900V17h2V9z"/><path d="M5.500 13v4c0 2 3 4 6.500 4s6.500-2 6.500-4v-4l-6.500 3.500z" opacity=".8"/></symbol><symbol id="i-chat" viewBox="0 0 24 24"><path d="M3 3.500h18V16H10.500L5.500 20.500V16H3z"/><circle cx="8" cy="9.800" r="1.300" fill="rgba(0,0,0,.42)"/><circle cx="12" cy="9.800" r="1.300" fill="rgba(0,0,0,.42)"/><circle cx="16" cy="9.800" r="1.300" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-medal" viewBox="0 0 24 24"><path d="M6.500 1.500h4l1.500 6-3.500 1.500zM17.500 1.500h-4L12 7.500l3.500 1.500z" opacity=".75"/><circle cx="12" cy="15" r="6.500"/><path d="m12 11.300 1.100 2.300 2.500.3-1.800 1.700.5 2.500-2.300-1.300-2.300 1.300.5-2.500-1.800-1.700 2.500-.3z" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><circle cx="12" cy="12" r="7" fill="rgba(0,0,0,.42)"/><circle cx="12" cy="12" r="3.800"/><circle cx="12" cy="12" r="1.400" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-glove" viewBox="0 0 24 24"><path d="M6 22v-7.500L3.500 10a1.700 1.700 0 0 1 3-1.600L8 10.500V4.500a1.500 1.500 0 0 1 3 0V3.500a1.500 1.500 0 0 1 3 0V4.500a1.500 1.500 0 0 1 3 0V12l1.200-1.800a1.700 1.700 0 0 1 2.800 1.900L19 17.500V22z"/><path d="M6 19h13" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.600" stroke-linecap="round"/></symbol><symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 1.500 3.500 4.800v6.500c0 5.200 3.600 9.600 8.500 11.200 4.900-1.600 8.500-6 8.500-11.200V4.800z"/><path d="m8.200 12 2.800 2.800 4.800-5.300" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-chart" viewBox="0 0 24 24"><rect x="2.500" y="12" width="5" height="9.500" rx="1.200"/><rect x="9.500" y="2.500" width="5" height="19" rx="1.200"/><rect x="16.500" y="7.500" width="5" height="14" rx="1.200"/></symbol><symbol id="i-up" viewBox="0 0 24 24"><path d="M12 1.800 2.800 12H8v10h8V12h5.200z"/></symbol><symbol id="i-mic" viewBox="0 0 24 24"><rect x="8" y="1.500" width="8" height="13" rx="4"/><path d="M4.500 11a7.500 7.500 0 0 0 15 0M12 18.500v3.500M8 22h8" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-pad" viewBox="0 0 24 24"><path d="M6.500 5.500h11a5 5 0 0 1 5 4.500l.9 5.500a3.300 3.300 0 0 1-5.800 2.600L16.200 16H7.800l-1.400 2.100A3.300 3.300 0 0 1 .6 15.500L1.500 10a5 5 0 0 1 5-4.500z"/><path d="M7.500 8.800v4.400M5.300 11h4.400" fill="none" stroke="rgba(0,0,0,.42)" stroke-width="1.800" stroke-linecap="round"/><circle cx="16" cy="10" r="1.300" fill="rgba(0,0,0,.42)"/><circle cx="18.700" cy="12.300" r="1.300" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-dice" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="7.800" cy="7.800" r="1.700" fill="rgba(0,0,0,.42)"/><circle cx="16.200" cy="7.800" r="1.700" fill="rgba(0,0,0,.42)"/><circle cx="12" cy="12" r="1.700" fill="rgba(0,0,0,.42)"/><circle cx="7.800" cy="16.200" r="1.700" fill="rgba(0,0,0,.42)"/><circle cx="16.200" cy="16.200" r="1.700" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 21.800 3 12.800A5.800 5.800 0 0 1 12 5.800a5.800 5.800 0 0 1 9 7z"/></symbol><symbol id="i-speaker" viewBox="0 0 24 24"><path d="M2 8.800h4.800L13 3.500v17l-6.200-5.300H2z"/><path d="M16.500 8.300a5 5 0 0 1 0 7.400M19.800 5a9.500 9.500 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-screen" viewBox="0 0 24 24"><rect x="1.500" y="3" width="21" height="14" rx="2.800"/><path d="M8 21h8M12 17.500V21" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-bed" viewBox="0 0 24 24"><path d="M1.500 4h2.500v8h16.500a2.500 2.500 0 0 1 2.500 2.500V19h-2.500v-2.500H4V19H1.500z"/><rect x="5.500" y="6.500" width="5.500" height="3.800" rx="1.800" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-dumb" viewBox="0 0 24 24"><rect x="1.500" y="8" width="3.500" height="8" rx="1"/><rect x="4.500" y="5.500" width="3.500" height="13" rx="1.200"/><rect x="8" y="10.800" width="8" height="2.400"/><rect x="16" y="5.500" width="3.500" height="13" rx="1.200"/><rect x="19" y="8" width="3.500" height="8" rx="1"/></symbol><symbol id="i-cards" viewBox="0 0 24 24"><rect x="3" y="5" width="11" height="15" rx="2" transform="rotate(-10 8.5 12.5)" opacity=".55"/><rect x="9" y="3" width="12" height="17" rx="2"/><path d="M15 8.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="var(--bg,#0f121d)"/></symbol><symbol id="i-seed" viewBox="0 0 24 24"><path d="M11 22V12h2v10z"/><path d="M12 12C12 6 8 3.500 2.500 4c0 5 3.500 8 9.500 8z"/><path d="M13 14c0-5 3.500-8 8.500-7.500 0 4.500-3 7.500-8.500 7.500z" opacity=".75"/></symbol><symbol id="i-apple" viewBox="0 0 24 24"><path d="M12 7c2-1.800 5-1.500 6.700.7 2 2.700 1 8-1.500 11.300-1.300 1.700-2.500 2-3.300 1.500-.9-.5-1.700-.5-2.600 0-.8.500-2 .2-3.300-1.500C5.500 16.200 4.500 10.900 6.500 8.200 8.200 5.500 10.800 5.200 12 7z"/><path d="M12 7c0-2.300 1-3.700 3-4.500 0 2.300-1 3.800-3 4.500z" opacity=".75"/></symbol><symbol id="i-scale" viewBox="0 0 24 24"><rect x="11" y="3" width="2" height="16" rx="1"/><rect x="6" y="19" width="12" height="2.500" rx="1.200"/><rect x="3" y="5.800" width="18" height="2" rx="1"/><path d="M1.500 13.500 5 7.500l3.500 6c0 1.800-1.600 3-3.500 3s-3.500-1.200-3.500-3zM15.500 13.500l3.500-6 3.500 6c0 1.800-1.600 3-3.500 3s-3.500-1.200-3.500-3z"/></symbol><symbol id="i-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><path d="M16.500 7.500 13.500 13.500 7.500 16.500 10.500 10.500z" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-hand" viewBox="0 0 24 24"><path d="M7 11V5.500a1.500 1.500 0 0 1 3 0V10h.5V3.500a1.500 1.500 0 0 1 3 0V10h.5V4.500a1.500 1.500 0 0 1 3 0V11h.5V7.500a1.500 1.500 0 0 1 3 0V15c0 4.500-3 7.500-7.500 7.500-3.500 0-5.500-1.800-7-4.500L2.700 13.500c-.6-1.200.9-2.500 2-1.500z"/></symbol><symbol id="i-lizard" viewBox="0 0 24 24"><ellipse cx="11" cy="13" rx="6" ry="3.500"/><circle cx="18.500" cy="10.500" r="2.800"/><path d="M5.500 14C3 15 2 17.500 1.500 21c2-2.500 4-3.500 6.500-4z"/><path class="s" d="M8 15.500l-2 4M14 15.500l2 4M9 10.500 7 7M14 10.500l1.500-3.500" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="i-lion" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500"/><circle cx="12" cy="13" r="5.500" fill="rgba(255,255,255,.45)"/><circle cx="9.800" cy="12" r="1" fill="rgba(0,0,0,.42)"/><circle cx="14.200" cy="12" r="1" fill="rgba(0,0,0,.42)"/><path d="M10.800 15h2.400l-1.200 1.500z" fill="rgba(0,0,0,.42)"/></symbol><symbol id="i-power" viewBox="0 0 24 24"><path class="s" d="M12 3v8M6.300 6.500a8 8 0 1 0 11.400 0" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="i-menu" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="2.800" rx="1.400"/><rect x="3" y="10.600" width="18" height="2.800" rx="1.400"/><rect x="3" y="16.200" width="18" height="2.800" rx="1.400"/></symbol><symbol id="i-dl" viewBox="0 0 24 24"><path d="M12 22.200 2.800 12H8V2h8v10h5.200z"/></symbol></svg>',
  EMJ = {
    '🃏': 'cards',
    '💰': 'coin',
    '🏆': 'trophy',
    '⚽': 'ball',
    '🩹': 'band',
    '⭐': 'star',
    '💬': 'chat',
    '🏅': 'medal',
    '🎯': 'target',
    '🧤': 'glove',
    '🛡': 'shield',
    '📊': 'chart',
    '⬆': 'up',
    '🔎': 'search',
    '◐': 'contrast',
    '🔥': 'flame',
    '✨': 'sparkle',
    '⚠': 'warn',
    '✉': 'mail',
    '📬': 'mail',
    '📋': 'clip',
    '📄': 'clip',
    '📝': 'clip',
    '🤢': 'sick',
    '😵': 'sick',
    '🎓': 'cap',
    '⚡': 'bolt',
    '🌀': 'fluid',
    '🫧': 'fluid',
    '🌑': 'moon',
    '🏟': 'stadium',
    '📥': 'import',
    '📲': 'import',
    '⬇': 'dl',
    '🏠': 'home',
    '🧬': 'dna',
    '🧑\u200d💼': 'person',
    '👤': 'person',
    '👥': 'team',
    '✔': 'check',
    '✓': 'check',
    '✅': 'check',
    '↩': 'undo',
    '⚙': 'gear',
    '🛠': 'gear',
    '🎚': 'gear',
    '🔁': 'swap',
    '🔄': 'swap',
    '↺': 'swap',
    '⇄': 'swap',
    '❓': 'help',
    '💾': 'save',
    '⏸': 'pause',
    '▶': 'play',
    '⏩': 'ff',
    '📅': 'cal',
    '📣': 'mega',
    '💼': 'case',
    '🏢': 'build',
    '🏛': 'bank',
    '🔍': 'search',
    '✕': 'cross',
    '✘': 'cross',
    '✖': 'cross',
    '❌': 'cross',
    '📂': 'folder',
    '📁': 'folder',
    '🗂': 'folder',
    '🗑': 'trash',
    '🚀': 'rocket',
    '🔒': 'lock',
    '🤝': 'loan',
    '🩺': 'cross2',
    '🎲': 'dice',
    '☰': 'menu',
    '⚖': 'scale',
    '🎵': 'music',
    '🎶': 'music',
    '🔊': 'speaker',
    '🎮': 'pad',
    '🌌': 'orbit',
    '🪐': 'orbit',
    '🧭': 'compass',
    '😀': 'smile',
    '🙂': 'ok',
    '😐': 'meh',
    '😠': 'angry',
    '😴': 'bed',
    '🛌': 'bed',
    '💤': 'bed',
    '🎬': 'film',
    '📉': 'down',
    '🚨': 'siren',
    '📰': 'news',
    '🤖': 'robot',
    '🎤': 'mic',
    '🎙': 'mic',
    '👋': 'hand',
    '🙏': 'hand',
    '🏋': 'dumb',
    '⏻': 'power',
    '🖥': 'screen',
    '🔠': 'textsz',
    '❄': 'snow',
    '🌴': 'palm',
    '🪨': 'rock',
    '🦎': 'lizard',
    '🐯': 'tiger',
    '🦁': 'lion',
    '🏴\u200d☠': 'skull',
    '☠': 'skull',
    '🔋': 'battery',
    '👁': 'eye',
    '☄': 'comet',
    '🆕': 'sparkle',
    '🌱': 'seed',
    '🍎': 'apple',
  };
// Expression qui repère les emojis dans le texte pour les remplacer par les icônes du jeu.
const EMRE = new RegExp(
    '(' +
      Object.keys(EMJ)
        .sort((a, b) => b.length - a.length)
        .join('|') +
      ')\\uFE0F?',
    'g',
  ),
  EMT = new RegExp(EMRE.source);
// Parcourt la page et remplace chaque emoji par l'icône correspondante (appelée après chaque
// affichage).
function icoFix() {
  try {
    if (!document.getElementById('spr')) {
      const d = document.createElement('div');
      d.id = 'spr';
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = SPR;
      document.body.appendChild(d);
    }
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          !EMT.test(n.nodeValue) || /^(OPTION|TEXTAREA|SCRIPT|STYLE|SELECT|TITLE)$/.test(n.parentNode.nodeName) || n.parentNode.closest('#spr')
            ? 2
            : 1,
      }),
      L = [];
    while (w.nextNode()) L.push(w.currentNode);
    L.forEach((n) => {
      const pr = n.nodeValue.split(EMRE),
        f = document.createDocumentFragment();
      pr.forEach((x, i) => {
        if (i % 2) {
          const nm = EMJ[x];
          if (nm) {
            const t = document.createElement('template');
            t.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + nm + '"/></svg>';
            f.appendChild(t.content.firstChild);
          } else f.appendChild(document.createTextNode(x));
        } else if (x) f.appendChild(document.createTextNode(x));
      });
      n.parentNode.replaceChild(f, n);
    });
  } catch (e) {}
}

// Logos de la League et de la Cup (images).
const LGL = IMGS.i0,
  LGC = IMGS.i1;

// ======================================================================
// COUPE (CUP), SÉLECTIONS NATIONALES ET CALENDRIER
// ======================================================================
// Les sélections de la Cup : [planète, niveau, icône, équipe d'origine].
const TN0 = [
  ['Snow Kids', 13, '⟦sk⟧'],
  ['Shadows', 15, '⟦sh⟧'],
  ['Team Paradisia', 15, '⟦pa⟧'],
  ['Lightnings', 16, '⟦lt⟧'],
  ['Wambas', 10, '⟦wa⟧'],
  ['Rykers', 12, '⟦ry⟧'],
  ['Xenons', 14, '⟦xe⟧'],
  ['Pirates', 9, '⟦pi⟧'],
  ['Elektras', 11, '⟦el⟧'],
  ['Cyclopes', 10, '⟦cy⟧'],
  ['Technodroids', 14, '⟦te⟧'],
  ['Comet', 11, '⟦vg⟧'],
  ['Vortex', 14, '⟦kd⟧'],
  ['Ysolde', 12, '🪐'],
];
// Liste courante des sélections (version courte de TN0).
let TN = TN0.map((x) => x.slice(0, 3));
// Donne aux sélections les mêmes pouvoirs spéciaux que l'équipe de club dont elles sont issues.
function addNatFX() {
  TN0.forEach(([n]) => {
    if (FX[n]) {
    } else {
      FX[n] = { t: 'd', k: 'block', n: 'Dawn veil', d: 'Deflects an opposing attack at the last moment.' };
      PAL[n] = ['#1fb4d9', '#f2c6e8'];
      ACC[n] = '#6fd3ee';
    }
  });
}
// Choisit la liste d'équipes à utiliser selon le mode (League ou Cup).
const useT = () => {
  T = S && S.ctx == 'C' ? TN : TL;
};
// Liste des morceaux de partie qui changent quand on passe de la League à la Cup (mode « Les deux
// »).
const CF = ['t', 'md', 'fx', 'teams', 'res', 'hist', 'cup', 'obj', 'pal', 'mkt', 'form', 'mrp'];
// CALENDRIER : renvoie le jour de l'année du match numéro d (League : tous les 7 jours, Cup : tous
// les 14 jours).
// Jour du match n° d : la pause de mi-saison tombe à la moitié du calendrier (13 matchs sur 26, 17 sur 34...).
const lgHalf = () => {
  const f = S && (S.ctx == 'L' ? S.fx : S.alt && S.alt.fx);
  return f && f.length ? f.length / 2 : 13;
};
const dOf = (c, d) => (c == 'C' ? 11 + 14 * d : 8 + 7 * d + (d >= lgHalf() ? 14 : 0));
// Répartit les sélections de la Cup en 4 groupes équilibrés.
function assignG(tm) {
  const o = tm.map((t, i) => i).sort((a, b) => TN[b][1] - TN[a][1]),
    g = [];
  for (let k = 0; k < o.length; k += 4) {
    const pot = o.slice(k, k + 4).sort(() => Math.random() - 0.5),
      r = (k / 4) % 2 ? pot.reverse() : pot;
    r.forEach((i, j) => (tm[i].g = j));
  }
}
// Crée le calendrier des matchs de groupes de la Cup.
function schedG(tm) {
  const R = [[], [], []];
  for (let g = 0; g < 4; g++) {
    const ix = tm.map((t, i) => i).filter((i) => tm[i].g === g),
      L = sched(ix.length),
      h = L.slice(0, L.length / 2);
    h.forEach((r, k) => r.forEach(([a, b]) => R[k].push([ix[a], ix[b]])));
  }
  return R;
}
// Renvoie le groupe d'une équipe de la Cup.
const grpOf = (t) => (S.ctx == 'C' ? S.teams.filter((x) => x.g === t.g) : S.teams.filter((x) => !x.nat && dvOf(x) == dvOf(t)));
// Classe des équipes : points, puis différence de buts, puis buts marqués.
const stdg = (a) => a.slice().sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf);
// Lettres des groupes de la Cup.
const GN = 'ABCD';
// Nom de la compétition (League ou Cup) pour un code donné.
// Galactik Cup : tous les matchs se jouent au Genèse Stadium (terrain neutre), ni à domicile ni à l'extérieur.
const GEN = 'Genesis Stadium';
const compName = (c) => (c == 'N' ? NB : c == 'C' ? 'Galactik Cup' : 'Galactik League');
// Liste des prochains événements du calendrier (matchs de League, de Cup…) avec leur jour.
function evs() {
  const o = [];
  if (S.md < S.fx.length) o.push([S.ctx, dOf(S.ctx, S.md)]);
  if (S.mode == 'D' && S.alt && S.alt.md < S.alt.fx.length) {
    const c = S.ctx == 'C' ? 'L' : 'C';
    o.push([c, dOf(c, S.alt.md)]);
  }
  if (NBU() && nbS().k < 6) o.push(['N', dN(S.nb.k)]);
  const od = { L: 0, C: 1, N: 2 };
  return o.sort((a, b) => a[1] - b[1] || od[a[0]] - od[b[0]]);
}
// Prochain événement du calendrier.
const nextEv = () => evs()[0];
// Échange les données League et Cup (mode « Les deux »).
function swapRaw() {
  const cur = {};
  CF.forEach((k) => (cur[k] = S[k]));
  CF.forEach((k) => {
    S[k] = S.alt[k];
  });
  S.alt = cur;
  S.ctx = S.ctx == 'C' ? 'L' : 'C';
  useT();
}
// Passe de la League à la Cup (ou inversement) à la demande du joueur.
function swapCtx() {
  if (S.mode != 'D' || !S.alt || V.m) return;
  swapRaw();
  natSyncAll();
  V.sel = null;
  V.mk = null;
  V.tab = 'ov';
  V.pf = null;
  save();
  render();
}
// Passe automatiquement dans la bonne compétition quand la date d'un match de l'autre mode arrive.
function ensureCtx() {
  const e = nextEv();
  if (e && e[0] != 'N' && e[0] != S.ctx && S.mode == 'D' && S.day >= e[1]) {
    swapRaw();
    natSyncAll();
    V.sel = null;
  }
}
// Équipes de la League, même quand on est dans la Cup.
const LGT = () => (S.ctx == 'C' ? (S.alt ? S.alt.teams : []) : S.teams);
// Listes de prénoms et noms utilisés pour créer des joueurs inventés.
const AN =
    'Kael Nyra Draven Vex Zane Iris Orin Juno Rex Mira Tovi Wren Sable Cobalt Nova Bolt Kaya Zulu Quill Opal Ravel Soren Talia Ulric Varek Xara Yara Aeon Brix'.split(
      ' ',
    ),
  BN =
    'Voss Ison Korr Nyx Tesh Anaya Chrome Reyes Kaidon Corrin Mbeki Renna Fessler Uhrik Ilarion Ferrat Sacha Talon Vray Aurin Delune Kell Vireth Kandor Vantor Doyle Fenn Kestrel Marlowe Storm'.split(
      ' ',
    );
// Liste des joueurs disponibles pour une sélection nationale.
function natPool(pl) {
  // Anciennes parties : les talents recrutés étaient rangés sous le nom de l'équipe au lieu de la planète.
  if (S.free)
    Object.keys(S.free).forEach((k) => {
      if (k != pl && planet(k) == pl && Array.isArray(S.free[k])) {
        (S.free[pl] = S.free[pl] || []).push(...S.free[k]);
        delete S.free[k];
      }
    });
  const o = [],
    seen = new Set();
  LGT().forEach((t) =>
    t.sq.forEach((p) => {
      if (planet(p.og || t.name) == pl && !seen.has(p.n)) {
        seen.add(p.n);
        o.push(p);
      }
    }),
  );
  ((S.free && S.free[pl]) || []).forEach((p) => {
    if (!seen.has(p.n)) {
      seen.add(p.n);
      o.push(p);
    }
  });
  return o;
}
// Complète une sélection avec des joueurs fictifs si elle n'a pas assez de monde.
function natFill(pl) {
  if (pl == MKD.nat) {
    S.free = S.free || {};
    const f = (S.free[pl] = S.free[pl] || []);
    if (!f.length && natPool(pl).length < 12) mkRos().forEach((p) => f.push(p));
  }
  const need = 12 - natPool(pl).length;
  if (need <= 0) return;
  S.free = S.free || {};
  const f = (S.free[pl] = S.free[pl] || []),
    U = new Set(
      LGT()
        .flatMap((t) => t.sq.map((p) => p.n))
        .concat(
          Object.values(S.free)
            .flat()
            .map((p) => p.n),
        ),
    ),
    lv = (TN.find((x) => planet(x[0]) == pl) || [0, 12])[1],
    ps = [0, 1, 1, 2, 2, 2, 3, 3, 1, 2, 3, 0];
  for (let i = 0; i < need; i++)
    f.push({
      ...nomNG(pl, U),
      p: POS[ps[i % 12]],
      o: Math.round(46 + lv * 1.4 + Math.random() * 14),
      e: 100,
      f: (30 + Math.random() * 60) | 0,
      g: 0,
      og: pl,
    });
}
// Remplit toutes les sélections.
const natFillAll = () => TN.forEach((n) => natFill(planet(n[0])));
// Reconstruit l'équipe d'une sélection à partir des meilleurs joueurs de la planète.
function natSync(t, fresh) {
  const pl = planet(t.name);
  if (natPool(pl).length < 12) natFill(pl);
  const pool = natPool(pl),
    by = new Map(pool.map((p) => [p.n, p]));
  if (fresh) t.ros = null;
  let ros = (t.ros || []).filter((n) => by.has(n));
  if (ros.length < 12)
    pool
      .slice()
      .sort((a, b) => b.o - a.o)
      .forEach((p) => {
        if (ros.length < 14 && !ros.includes(p.n)) ros.push(p.n);
      });
  t.ros = ros;
  const cur =
    t.lun ||
    ((t.sq || []).filter(Boolean).length && (t.lu || []).map((i) => (t.sq[i] ? t.sq[i].n : null))) ||
    [];
  delete t.lun;
  t.sq = ros.map((n) => by.get(n));
  t.lu = cur.map((n) => (n ? t.sq.findIndex((p) => p.n == n) : -1));
  if (t.lu.length < 7 || t.lu.includes(-1) || new Set(t.lu).size < t.lu.length) autoLU(t);
}
// Met à jour toutes les sélections.
function natSyncAll() {
  if (!S) return;
  [S.teams, S.alt ? S.alt.teams : []].forEach((a) =>
    (a || []).forEach((t) => {
      if (t.nat) natSync(t);
    }),
  );
}
// Prépare les sélections au début d'une partie.
function natPrep() {
  S.teams.forEach((t, i) => {
    if (t.nat) natSync(t, i != S.t);
  });
}
// Crée les équipes de la Cup.
function buildNat(ni) {
  const tm = TN.map(([name, l, em], ni0) => ({
      name,
      em,
      sq: [],
      ros: null,
      nat: 1,
      form: Object.keys(FORM)[(ni0 * 3 + 1) % Object.keys(FORM).length],
      m: 1,
      lu: [],
      pts: 0,
      pl: 0,
      gf: 0,
      ga: 0,
      w: 0,
      d: 0,
      l: 0,
    }));
  tm.forEach((t) => natSync(t));
  assignG(tm);
  return {
    t: ni,
    md: 0,
    fx: schedG(tm),
    teams: tm,
    res: [],
    hist: [],
    cup: null,
    obj: 2,
    pal: [],
    mkt: [],
    form: '',
  };
}

// ======================================================================
// SAUVEGARDE DE LA PARTIE : VERSION ET FORMAT
// ======================================================================
// DV = numéro du format de sauvegarde. GV = numéro de version affiché dans le jeu (À CHANGER à
// chaque mise à jour).
const DV = 2,
  GV = '1.51.4.3';
// Message à afficher lors d'une migration de vieille sauvegarde.
let MG = null;
// Transforme la partie en texte pour l'enregistrer.
const ser = () => {
  if (S) S.dv = DV;
  return JSON.stringify(S, (k, v) =>
    v && v.nat && v.sq ? { ...v, sq: undefined, lun: v.lu.map((i) => (v.sq[i] ? v.sq[i].n : null)) } : v,
  );
};
// Reconstruit la partie depuis un texte enregistré, en adaptant les anciennes sauvegardes
// (migration).
// Réparation d'un classement faussé : si un même match apparaît plusieurs fois dans une journée de l'historique,
// on garde un seul résultat par match et on recalcule le classement (points, buts, forme) à partir de l'historique.
function lgRepair(o, cx) {
  try {
    if (!o || !Array.isArray(o.teams) || !Array.isArray(o.hist)) return false;
    let dup = false;
    const H = o.hist.map((L) => {
      if (!Array.isArray(L)) return L;
      const m = new Map();
      L.forEach((z) => {
        const k = z[0] + '-' + z[1];
        if (m.has(k)) dup = true;
        m.set(k, z);
      });
      return [...m.values()];
    });
    if (!dup) return false;
    o.teams.forEach((t) => {
      t.pts = t.pl = t.gf = t.ga = t.w = t.d = t.l = 0;
      if (t.fm) t.fm = [];
    });
    H.forEach((L) =>
      (L || []).forEach(([h, a, x, y]) => {
        [[h, x, y], [a, y, x]].forEach(([i, g, c]) => {
          const t = o.teams[i];
          if (!t) return;
          t.pl++;
          t.gf += g;
          t.ga += c;
          if (g > c) (t.w++, (t.pts += 3));
          else if (g == c) (t.d++, t.pts++);
          else t.l++;
          if ((cx || o.ctx) != 'C' && (t.fm = t.fm || [])) (t.fm.push(g > c ? 'V' : g == c ? 'N' : 'D'), t.fm.length > 5 && t.fm.shift());
        });
      }),
    );
    o.hist = H;
    return true;
  } catch (e) {
    return false;
  }
}
const hyd = (s) => {
  MG = null;
  // Sauvegardes créées avant le jeu de cartes : le mode Galactik Cartes y est activé automatiquement
  // (une carrière où il a été décoché à la création garde tcg = null et reste sans jeu de cartes).
  if (s && s.tcg === undefined) s.tcg = { on: 1 };
  // Contenu caché : fenêtre d'apparition (journées 4 à 10 de la saison 1 ; anciennes sauvegardes : prochaine fenêtre possible).
  if (s && s.mkl === undefined && !s.mk) {
    const lg = s.ctx == 'C' && s.alt ? s.alt : s,
      md = lg.md || 0,
      late = (s.season || 1) > 1 || md > 3,
      left = (lg.fx || []).length - md;
    s.mkl = late ? (left >= 4 ? { st: 'wait', ws: s.season || 1, wm: Math.max(3, md) } : { st: 'wait', ws: (s.season || 1) + 1, wm: 3 }) : { st: 'wait', ws: 1, wm: 3 };
  }
  // Les interviews ne passent plus par la messagerie (fenêtre de conférence de presse) : on retire les anciens mails d'interview.
  if (s && Array.isArray(s.mail)) s.mail = s.mail.filter((m) => !/^Interview/.test(m.t || ''));
  // Planètes renommées pour coller à la série (Rykhar, Électra, Cyclos, Xéna) : remplacées partout dans la sauvegarde.
  if (s && /Rykhar|\u00c9lectra|Cyclos|X\u00e9na/.test(JSON.stringify(s))) {
    const q = JSON.parse(
      JSON.stringify(s)
        .split('Rykhar').join('Unadar')
        .split('\u00c9lectra').join('Hekton\u00efa')
        .split('Cyclos').join('Cyclopia')
        .split('X\u00e9na').join('Xenon Archipelago'),
    );
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, q);
  }
  // Anciens noms d'équipes (renommées « Comet » et « Vortex ») : on les remplace partout dans la sauvegarde.
  if (s && /Comet(?:es|ès)? de Vega|Comètes|Vortex de Kaldor/.test(JSON.stringify(s))) {
    const q = JSON.parse(JSON.stringify(s).split('Comètes de Vega').join('Comet').split('Comètes').join('Comet').split('Vortex de Kaldor').join('Vortex'));
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, q);
  }
  if (s && JSON.stringify(s).includes('Volt\u00e9ris')) {
    const q = JSON.parse(JSON.stringify(s).split('Volt\u00e9ris').join('Xzion'));
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, q);
  }
  if (s) {
    // Classement faussé par des matchs simulés plusieurs fois : réparé automatiquement au chargement.
    if (lgRepair(s)) s.rpd = 1;
    if (s.alt) lgRepair(s.alt, s.ctx == 'C' ? 'L' : 'C');
    if (s.hist && s.hist[s.md] && s.hist[s.md].length && s.simd == null) s.simd = s.season + ':' + s.ctx + ':' + s.md;
    s.mode = s.mode || 'L';
    s.ctx = s.ctx || 'L';
    (s.teams || []).forEach((t, ti_) => {
      if (t.fs && !FORM[t.fs]) delete t.fs;
      if (t.sty == null && !t.ti && !t.nat && ti_ !== s.t) { try { aiTac(t); } catch (e) {} }
      if (!FORM[t.form]) {
        t.form = '2-3-1';
        try {
          autoLU(t);
        } catch (e) {}
      }
    });
    const d = s.dv || 0;
    if (d > DV) {
      MG = { n: 1 };
      const e = new Error('newer');
      e.newer = 1;
      throw e;
    }
    if (d < 2) {
      // Avant la version à divisions : la Ligue a changé de fond en comble, la sauvegarde n'est plus jouable.
      const e = new Error('old');
      e.old = 1;
      throw e;
    }
    if (d < DV) {
      MG = { n: 0 };
      s.dv = DV;
    }
  }
  return s;
};
// Marché des transferts de la Cup (joueurs libres de la planète).
function natMkt() {
  if (!S.mkt || !S.mkt.length) S.mkt = mkt();
  const t = me(),
    pl = planet(t.name),
    pool = natPool(pl),
    inR = new Set(t.ros);
  NAV = pool.filter((p) => !inR.has(p.n)).sort((a, b) => b.o - a.o);
  return (
    `<div class="card"><b>💰 ${money(S.cash)}</b> <span class="mu">· ${t.ros.length}/16 players called up (11 minimum)</span> ${vwBtn()}</div><div class="card mu">For ${pl}, you can only call up players born on your planet, whatever their club. Their fatigue and injuries carry over to their club.</div><h2>Called-up players</h2><div class="card"><div class="pg">` +
    t.sq
      .map((p, i) => [p, i])
      .filter(([p, i]) => !t.lu.includes(i))
      .map(([p, i]) =>
        pc(
          p,
          V.mk == 'rl' + i ? 'sel' : '',
          `nk('rl',${i})`,
          `<div><b>${V.mk == 'rl' + i ? 'Release?' : 'Sub.'}</b></div>`,
        ),
      )
      .join('') +
    `</div><div class="mu">Tap a substitute to release him from the squad (starters cannot be released).</div></div><h2>Available players from ${pl}</h2><div class="card"><div class="pg">` +
    (NAV.length
      ? NAV.map((p, i) =>
          pc(
            p,
            V.mk == 'cv' + i ? 'sel' : '',
            `nk('cv',${i})`,
            `<div><b>${V.mk == 'cv' + i ? 'Call up?' : 'Call up'}</b></div>`,
          ),
        ).join('')
      : '<span class="mu">Every player from the planet is already called up.</span>') +
    `</div></div><h2>Talents to sign</h2><div class="card"><div class="pg">` +
    S.mkt
      .map((p, i) =>
        pc(
          p,
          V.mk == 'rc' + i ? 'sel' : '',
          `nk('rc',${i})`,
          `<div><b>${money(price(p) >> 1)}</b>${V.mk == 'rc' + i ? ' · confirm?' : ''}</div>`,
        ),
      )
      .join('') +
    `</div></div><h2>Staff</h2><div class="card">` +
    Object.keys(NS)
      .map(
        (k) =>
          `<div class="row"><span class="nm">${NS[k][0]} lvl ${S.staff[k]} <span class="mu">${NS[k][1]}</span></span><button onclick="up('${k}')" ${S.staff[k] >= 5 || S.cash < S.staff[k] * 800 ? 'disabled' : ''}>+ ${S.staff[k] * 800}</button></div>`,
      )
      .join('') +
    `</div>` +
    coachCard() +
    nnModal()
  );
}
// Mémoire de la navigation dans le marché.
let NAV = [];
// Clic sur un joueur du marché de la Cup (1er clic = confirmer, 2e = acheter).
function nk(a, i) {
  const k = a + i;
  if (V.mk != k) {
    V.mk = k;
    return render();
  }
  V.mk = null;
  if (a == 'rc' || a == 'cv') {
    // Choix du numéro de maillot avant de recruter ou de convoquer.
    const p0 = a == 'rc' ? S.mkt[i] : NAV[i];
    if (!p0) return render();
    V.nn = { a, i, n: p0.n, num: numFree(p0.nc || 0, p0.n) };
    return render();
  }
  const t = me(),
    pl = planet(t.name);
  if (a == 'rl') {
    const p = t.sq[i];
    if (p && t.ros.length > 11 && !t.lu.includes(i)) {
      t.ros = t.ros.filter((n) => n != p.n);
      natSync(t);
    }
  } else if (a == 'cv') {
    const p = NAV[i];
    if (p && t.ros.length < 16) {
      t.ros.push(p.n);
      natSync(t);
    }
  } else if (a == 'rc') {
    const p = S.mkt[i];
    if (p && S.cash >= price(p) >> 1 && t.ros.length < 16) {
      tx('Recruitment', -(price(p) >> 1));
      S.mkt.splice(i, 1);
      S.free = S.free || {};
      (S.free[pl] = S.free[pl] || []).push(p);
      t.ros.push(p.n);
      natSync(t);
    }
  }
  save();
  render();
}
// Fenêtre de choix du numéro (marché de la Cup).
function nnSet(v) {
  if (!V.nn) return;
  V.nn.num = Math.max(1, Math.min(99, Math.round(+v) || 1));
  render();
}
function nnModal() {
  const o = V.nn;
  if (!o) return '';
  const p = o.a == 'rc' ? S.mkt.find((q) => q.n == o.n) : NAV.find((q) => q.n == o.n);
  if (!p) return '';
  const u = numUser(o.num, p.n),
    cost = o.a == 'rc' ? price(p) >> 1 : 0;
  return `<div class="mo" onclick="V.nn=null;render()"><div class="card ofm" style="max-width:420px" onclick="event.stopPropagation()"><div class="ofh"><b>${o.a == 'rc' ? 'Sign' : 'Call up'} ${p.n}</b><button class="pfx" onclick="V.nn=null;render()" aria-label="Close">✕</button></div><div class="mu" style="margin:6px 0">${p.p} · rating ${p.o}${cost ? ' · cost ' + cost + ' cr.' : ''}</div><div class="ofg"><span>Shirt number (Cup)</span><div class="ofa2"><button onclick="nnSet(${o.num - 1})">−1</button><input type="number" min="1" max="99" value="${o.num}" onchange="nnSet(+this.value)"><button onclick="nnSet(${o.num + 1})">+1</button></div><em>1 to 99</em></div>${u ? `<div class="oft" style="color:#e5484d">No. ${o.num} is already worn by ${u.n}: choose another number.</div>` : `<div class="oft" style="color:#2fb36b">No. ${o.num} is free.</div>`}<div class="ctl" style="justify-content:center;margin-top:8px"><button class="p" onclick="nnGo()" ${u || (cost && S.cash < cost) ? 'disabled' : ''}>Confirm</button><button onclick="V.nn=null;render()">Cancel</button></div></div></div>`;
}
function nnGo() {
  const o = V.nn;
  if (!o) return;
  const t = me(),
    pl = planet(t.name);
  if (o.a == 'cv') {
    const p = NAV.find((q) => q.n == o.n);
    if (p && t.ros.length < 16 && !numUser(o.num, p.n)) {
      p.nc = o.num;
      t.ros.push(p.n);
      natSync(t);
    }
  } else {
    const i = S.mkt.findIndex((q) => q.n == o.n),
      p = S.mkt[i];
    if (p && S.cash >= price(p) >> 1 && t.ros.length < 16 && !numUser(o.num, p.n)) {
      tx('Recruitment', -(price(p) >> 1));
      S.mkt.splice(i, 1);
      S.free = S.free || {};
      (S.free[pl] = S.free[pl] || []).push(p);
      p.nc = o.num;
      t.ros.push(p.n);
      natSync(t);
    }
  }
  V.nn = null;
  save();
  render();
}
// Page du marché : version League ou Cup selon le mode.
const mktView = () => (S.ctx == 'C' ? natMkt() : mktViewL());
// Mail de bienvenue d'une sélection nationale.
function welcomeN(ni) {
  S.obj = 2;
  mail(
    'Welcome as head of the national team of ' + TN[ni][0],
    'The federation entrusts you with the national team of ' +
      TN[ni][0] +
      ' for the Galactik Cup, played like a World Cup: group stage (3 matches), then quarter-finals, semi-finals and final. Goal: finish in the top 2 of your group. You can only call up players born on your planet. Check the Call-ups tab and the Calendar.',
  );
}
// Passage à la saison suivante (League ou Cup, selon ce qui reste à jouer).
function newSeason() {
  if (S.mode == 'D' && S.alt && S.alt.md < S.alt.fx.length) {
    swapRaw();
    natSyncAll();
    V.tab = 'ov';
    mail(
      'Season in progress',
      'There are still matches to play in ' + compName(S.ctx) + ' before you can start the new season.',
    );
    save();
    return render();
  }
  load('New season…', newSeason0);
}
// ÉQUIPES QUI REJOIGNENT LA LIGUE À PARTIR DE LA SAISON 2 : [nom, niveau, écusson, formation, effectif
// (nom, poste, note)]. 12 joueurs chacune : 2 gardiens, 3 défenseurs, 4 milieux, 3 attaquants.
const NEWT = [
  {
    n: 'Quasars',
    l: 14,
    em: '⟦~1.1.0.0b0b1e.ffc83d.ffffff⟧',
    f: '3-1-2',
    r: [
      ['Orion Valk', 'GK', 73], ['Pax Lumen', 'GK', 60],
      ['Vesper Nox', 'DEF', 71], ['Kael Aphélie', 'DEF', 67], ['Tamsin Corona', 'DEF', 64],
      ['Solène Zénith', 'MID', 76], ['Rigel Orbis', 'MID', 70], ['Lyra Fusion', 'MID', 62], ['Eclipse Doran', 'MID', 60],
      ['Altaïr Brandt', 'ATT', 80], ['Nova Tessel', 'ATT', 74], ['Pollux Ardent', 'ATT', 58],
    ],
  },
  {
    n: 'Echoes',
    l: 14,
    em: '⟦~5.2.13.6a45c8.ff8fd0.ffffff⟧',
    f: '1-3-2',
    r: [
      ['Sélène Aurelle', 'GK', 70], ['Aldo Chorale', 'GK', 58],
      ['Ambre Tessiture', 'DEF', 68], ['Corvin Aigu', 'DEF', 66], ['Ludo Refrain', 'DEF', 58],
      ['Liora Cantabile', 'MID', 76], ['Thaddée Coda', 'MID', 73], ['Noé Sonore', 'MID', 71], ['Elsa Timbre', 'MID', 69],
      ['Mathis Vibrato', 'ATT', 72], ['Iris Fugue', 'ATT', 68], ['Basile Octave', 'ATT', 62],
    ],
  },
  {
    n: 'Titans',
    l: 14,
    em: '⟦~7.0.12.5a5f6b.c97a3a.e8e8e8⟧',
    f: '3-2-1',
    r: [
      ['Brann Ossak', 'GK', 74], ['Gus Tellur', 'GK', 58],
      ['Durgan Pilastre', 'DEF', 78], ['Hela Mont', 'DEF', 71], ['Rogh Strate', 'DEF', 69],
      ['Torvald Basalte', 'MID', 66], ['Ilka Sédim', 'MID', 64], ['Vessa Cairn', 'MID', 62], ['Pavel Moraine', 'MID', 59],
      ['Gorm Brisecœur', 'ATT', 73], ['Aldra Silex', 'ATT', 68], ['Sita Gneiss', 'ATT', 57],
    ],
  },
  {
    n: 'Mirage',
    l: 14,
    em: '⟦~4.3.7.d9a441.7a3b1d.f4d08a⟧',
    f: '2-2-2',
    r: [
      ['Idris Nafar', 'GK', 72], ['Omar Hadj', 'GK', 57],
      ['Samir Dune', 'DEF', 70], ['Tahar Oasis', 'DEF', 66], ['Rhaïs Tamarin', 'DEF', 63],
      ['Zahra Cimeterre', 'MID', 76], ['Naël Sirocco', 'MID', 68], ['Yanis Ergan', 'MID', 61], ['Amal Saline', 'MID', 59],
      ['Kenzo Mirabel', 'ATT', 79], ['Loubna Scarab', 'ATT', 73], ['Joran Sabel', 'ATT', 58],
    ],
  },
  {
    n: 'Nocturnes',
    l: 13,
    em: '⟦~2.1.6.2a1b4a.c9ccd8.ffffff⟧',
    f: '3-2-1',
    r: [
      ['Vael Sombrelune', 'GK', 72, 'Shadows'], ['Orsk Pénombre', 'GK', 58, 'Wambas'],
      ['Mirel Crépuscule', 'DEF', 70, 'Shadows'], ['Tarn Obscure', 'DEF', 66, 'Rykers'], ['Dessa Nuit-Claire', 'DEF', 62, 'Xenons'],
      ['Ilyan Veilleuse', 'MID', 73, 'Shadows'], ['Noct Aurelin', 'MID', 69, 'Shadows'], ['Sora Lueur', 'MID', 63, 'Snow Kids'], ['Brume Halden', 'MID', 59, 'Wambas'],
      ['Kyr Ténébrion', 'ATT', 77, 'Shadows'], ['Livia Étiole', 'ATT', 66, 'Xenons'], ['Zeph Mistral', 'ATT', 57, 'Comet'],
    ],
  },
  {
    n: 'Cumulus',
    l: 14,
    em: '⟦~3.0.0.5f6b82.ffd23f.ffffff⟧',
    f: '2-1-3',
    r: [
      ['Aron Nimbus', 'GK', 71, 'Rykers'], ['Pell Cirrus', 'GK', 57, 'Snow Kids'],
      ['Ezra Stratos', 'DEF', 69, 'Lightnings'], ['Maëla Grésil', 'DEF', 65, 'Wambas'], ['Bram Alto', 'DEF', 60, 'Xenons'],
      ['Ondine Voltaire', 'MID', 75, 'Lightnings'], ['Rafe Éther', 'MID', 70, 'Lightnings'], ['Jun Tonnerre', 'MID', 62, 'Shadows'],
      ['Ciel Arcane', 'ATT', 78, 'Lightnings'], ['Dario Orage', 'ATT', 72, 'Snow Kids'], ['Eliot Zénon', 'ATT', 63, 'Comet'], ['Faye Éclair', 'ATT', 58, 'Xenons'],
    ],
  },
  {
    n: 'Magmas',
    l: 12,
    em: '⟦~6.0.12.1c1612.ff7a1f.ffd08a⟧',
    f: '3-1-2',
    r: [
      ['Korg Basaltin', 'GK', 73, 'Rykers'], ['Thel Cendre', 'GK', 56, 'Shadows'],
      ['Draz Obsidien', 'DEF', 72, 'Rykers'], ['Hadra Fumerolle', 'DEF', 68, 'Rykers'], ['Varn Scorie', 'DEF', 61, 'Lightnings'],
      ['Ignis Kalder', 'MID', 70, 'Rykers'], ['Pyra Caldera', 'MID', 66, 'Rykers'], ['Orlan Tuf', 'MID', 59, 'Wambas'], ['Cinder Vorn', 'MID', 57, 'Comet'],
      ['Rhok Éruptis', 'ATT', 74, 'Rykers'], ['Sabe Lapilli', 'ATT', 65, 'Xenons'], ['Mako Pyrite', 'ATT', 58, 'Snow Kids'],
    ],
  },
];
// Fait entrer les trois nouvelles équipes dans la Ligue (à partir de la saison 2). Les effectifs sont créés
// une fois pour toutes ; le calendrier est ensuite refait avec toutes les équipes.
// Crée l'équipe (effectif de 12 joueurs, formation de départ) ; d = ajustement de difficulté des notes.
function mkNewTeam(x, d) {
  const sq = x.r.map(([n, p, o, g]) => ({
    n,
    p,
    o: Math.max(35, Math.min(95, o + d)),
    e: 100,
    f: 55 + ((n.length * 7) % 35),
    g: 0,
    og: g || x.n,
  }));
  const t = { name: x.n, em: x.em, sq, form: x.f, m: 1, lu: [], pts: 0, pl: 0, gf: 0, ga: 0, w: 0, d: 0, l: 0, fr: 1 };
  autoLU(t);
  aiTac(t);
  return t;
}
// Tactique de départ des équipes IA : un style de jeu cohérent avec leur formation (mentalité, pressing, consignes).
function aiTac(t, r) {
  if (!t) return;
  const f = FORM[t.form] || FORM['2-3-1'],
    d = f[1], a = f[3],
    pool = a >= 3 ? [5, 2, 8, 6] : d >= 3 ? [9, 7, 8, 1] : a == 2 ? [2, 4, 5, 7, 1] : [1, 3, 4, 6, 7],
    i = pool[Math.floor((r ? r() : Math.random()) * pool.length)],
    st = TSTY[i];
  t.sty = i;
  t.ti = Object.assign({}, st.s);
  t.m = st.m;
  t.pr = st.pr;
}
function newTeams() {
  // Toutes les équipes sont désormais dans la Ligue dès la saison 1 (divisions).
  return false;
  if (S.ctx == 'C') return false;
  const miss = NEWT.filter((x) => !S.teams.some((t) => t.name == x.n)),
    d = [-2, 0, 2][S.df ?? 1];
  if (!miss.length) return false;
  miss.forEach((x) => S.teams.push(mkNewTeam(x, d)));
  return miss.map((x) => x.n);
}
// Remet à zéro les compétitions pour une nouvelle saison.
function resetC() {
  mkJoin();
  const nw = newTeams();
  // Ligue : montées et descentes décidées en fin de saison.
  if (S.ctx != 'C') lgApply();
  
  S.teams.forEach((t) => {
    t.pts = t.pl = t.gf = t.ga = t.w = t.d = t.l = 0;
    if (!t.nat) {
      t.sq.forEach((p) => {
        p.o = Math.max(40, Math.min(95, p.o));
        p.e = 100;
        p.g = 0;
      });
      // Les équipes IA changent de formation d'une saison à l'autre.
      if (t !== me() && !t.fr) {
        const ks = Object.keys(FORM);
        t.form = ks[(Math.random() * ks.length) | 0];
        delete t.fs;
        aiTac(t);
      }
      autoLU(t);
    } else {
      t.sq.forEach((p) => {
        p.e = 100;
        p.g = 0;
      });
      natSync(t, t != me());
    }
  });
  S.teams.forEach((t) => delete t.fr);
  if (nw && S.ctx == 'L') {
    const NP = { Quasars: 'the Quasars (Hélion)', Titans: 'the Titans (Kéthros)', Mirage: 'Mirage (Sahélis)', Echoes: 'the Echoes (Lyrrhia)', Nocturnes: 'the Nocturnes (Ombra)', Cumulus: 'the Cumulus (Xzion)', Magmas: 'the Magmas (Unadar)' },
      L = nw.map((n) => NP[n]);
    mail(
      nw.length > 1 ? nw.length + ' new teams join the League' : 'A new team joins the League',
      'Manager,\n\nFrom this season, ' + (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]) + ' ' + (L.length > 1 ? 'rejoignent' : 'rejoint') + ' the Galactic League. The season now has ' + (S.teams.length * 2 - 2) + ' matchdays' + (S.teams.length % 2 ? ' (each club rests one matchday per round: odd number of teams)' : '') + '.\n\nThe secretariat',
    );
  }
  if (S.ctx != 'C') {
    contracts();
    youth();
  }
  S.hist = [];
  S.mrp = {};
  S.form = '';
  S.md = 0;
  S.res = [];
  S.cup = null;
  S.mkt = mkt();
  if (S.ctx == 'C') {
    assignG(S.teams);
    S.fx = schedG(S.teams);
  } else S.fx = lgSched();
}
// Prépare tout ce qu'il faut pour démarrer une nouvelle saison.
function newSeason0() {
  stRoll();
  resetC();
  if (S.mode == 'D' && S.alt) {
    swapRaw();
    resetC();
    swapRaw();
    natSyncAll();
  }
  if (S.mode == 'C' && S.alt) {
    
    S.alt.teams.forEach((t) =>
      t.sq.forEach((p) => {
        p.age = (p.age ?? 25) + 1;
        ageUp(p);
        p.e = 100;
        p.g = 0;
      }),
    );
  }
  S.day = 0;
  S.season++;
  if (S.season == 2 && S.ctx != 'C' && S.teams.some((t) => t.name == 'Tigres Rouges'))
    mail(
      'The Breath of Akillian awakens in the Tigres Rouges',
      'Manager,\n\nFrom this season, the Tigres Rouges finally show the Breath of Akillian: their players become compatible with the Snow Kids\' Breath and their cybernetic boots are no longer needed.',
    );
  if (S.nb) {
    S.nb.k = 0;
    S.nb.nx = null;
  }
  S.fn = {};
  S.fh = [];
  tx('Season allowance', 500);
  V.tab = 'club';
  save();
  render();
}


// ======================================================================
// CONTENU CACHÉ (débloqué en jouant) : ne rien décrire ici pour ne pas gâcher la surprise
// ======================================================================
// Contenu caché : voir la note de la section.
const NB = String.fromCharCode(78, 101, 116, 104, 101, 114, 98, 97, 108, 108),
  LGN = IMGS.i2;
// Contenu caché.
let NBM = false;
// Contenu caché : indique s'il est débloqué.
const NBU = () => {
  try {
    return NBM || localStorage.getItem('gm_pf') == 'k4';
  } catch (e) {
    return NBM;
  }
};
// Contenu caché : déblocage.
function nbUnlock() {
  NBM = true;
  try {
    localStorage.setItem('gm_pf', 'k4');
  } catch (e) {}
}
// Contenu caché.
const dN = (k) => 20 + 30 * k,
  nbS = () => S.nb || (S.nb = { k: 0, w: 0, l: 0, t: 0, ops: [], nx: null, seen: 0 }),
  QZ = '​';
// Contenu caché.
const NBOP = [
    'Okar Dane',
    'Sylla Voss',
    'Brannok',
    'Teo Lanz',
    'Mirra Quell',
    'Hadrian Ko',
    'Zeph Arden',
    'Nolan Kreed',
    'Vesper Ink',
    'Iron Tess',
    'Cael Dray',
    'Lumi Orsk',
  ],
  NBA = (p) => p.o + ({ ATT: 4, MID: 2, DEF: -2, GK: -5 }[p.p] || 0),
  NBD = (p) => p.o + ({ GK: 6, DEF: 4, MID: 0, ATT: -4 }[p.p] || 0);
// Contenu caché.
const QS = [
  [2, 4],
  [2, 12],
  [2, 20],
  [3, 3],
  [3, 11],
  [3, 19],
];
// Contenu caché : textes.
function qText(i) {
  const q = S.q;
  return [
    [
      'A small favour',
      'You don\'t know me. I know you. I have followed the clubs of the galaxy for a long time, and yours fascinates me: it hides far more than the table says.\n\nI am offering you a strange deal. Lose your next league match. A single defeat, nothing more. In exchange, I will show you what nobody in this galaxy sees: what sleeps behind the ball.\n\nYou hesitate? That\'s normal. But those who refuse never receive a second message, and they will never know what they let slip. One lost match for a door that opens... It\'s up to you.\n\n— Mr Nether',
    ],
    [
      'A name',
      'Good. My next request: field ' +
        q.x +
        ' among your starters in your next match. No explanation, no substitution.',
    ],
    [
      'Without light',
      'Your next match: win it without your Flux activating even once. Victory without the Flux, that is what I want to see.',
    ],
    [
      'The best on the bench',
      'Your best player, ' +
        q.x +
        ', must not start your next two consecutive matches. Let him watch.',
    ],
    ['Give everything', 'In a single match, use your three substitutions. All of them. I\'m counting.'],
    [
      'The final test',
      'Win a match with a Defensive mentality, with ' +
        q.x +
        ' on the bench. If you succeed, you will know everything.',
    ],
  ][i];
}
// Contenu caché.
function qOffer() {
  const q = S.q,
    t = me();
  if (q.n == 1) {
    const c = t.sq
      .map((p, i) => [p, i])
      .filter(([p, i]) => !p.inj && !t.lu.includes(i))
      .sort((a, b) => a[0].o - b[0].o)[0];
    q.x = c ? c[0].n : t.sq[0].n;
  }
  if (q.n == 3 || q.n == 5) {
    q.x = t.sq.slice().sort((a, b) => b.o - a.o)[0].n;
  }
  q.s = 'o';
  const [ti, b] = qText(q.n);
  mail(QZ + ti, b, [
    ['Accept', 'qa'],
    ['Decline', 'qr'],
  ]);
}
// Contenu caché.
function qAct(i, j) {
  const m = S.mail[i],
    a = m.a[j];
  m.a = null;
  if (a[1] == 'qa') {
    S.q.s = 'a';
    S.q.t = 0;
    S.q.c = 0;
    m.b += '\n\n→ You accepted.';
  } else {
    S.q.s = 'x';
    m.b += '\n\n→ You declined.';
  }
  save();
  render();
}
// Contenu caché : vérification d'une condition après chaque match.
function qCheck(M) {
  if (S.ctx == 'C' || S.mode == 'C' || M.cup) return;
  if (!S.q) S.q = NBU() ? { s: 'x' } : { n: 0, s: 'w', t: 0, c: 0 };
  const q = S.q;
  if (q.s == 'x') return;
  const t = me(),
    i = M.t.indexOf(t);
  if (i < 0) return;
  const g = M.sc[i],
    c = M.sc[1 - i],
    win = g > c,
    x = q.x ? t.sq.findIndex((p) => p.n == q.x) : -1,
    inL = x >= 0 && t.lu.includes(x);
  let done = false;
  if (q.s == 'a') {
    let ok = null;
    if (q.n == 0) ok = g < c;
    else if (q.n == 1) ok = inL;
    else if (q.n == 2) ok = win && !(M.fu && M.fu[i]);
    else if (q.n == 3) {
      if (!inL) {
        q.c++;
        if (q.c >= 2) ok = true;
      } else {
        q.c = 0;
        ok = false;
      }
    } else if (q.n == 4) ok = V.sub <= 0;
    else if (q.n == 5) ok = win && t.m == 0 && !inL;
    if (ok === true) {
      q.n++;
      q.t = 0;
      q.c = 0;
      q.s = 'w';
      done = true;
      if (q.n >= 6) return qWin();
      mail(
        QZ + 'Good',
        [
          'Perfect.',
          'Exactly what I expected.',
          'You learn fast.',
          'I knew you would go all the way.',
          'Only one left.',
        ][q.n - 1] + ' I will be in touch.',
      );
    } else if (ok === false) {
      q.t++;
      if (q.t >= 3) {
        q.s = 'x';
        mail(QZ + 'Disappointment', 'You have disappointed me. This conversation never took place.');
      } else
        mail(
          QZ + 'Not quite',
          'That is not what I asked. I\'ll give you another chance: the instruction stays the same.',
        );
    }
  }
  if (
    !done &&
    q.s == 'w' &&
    q.n < 6 &&
    (S.season > QS[q.n][0] || (S.season == QS[q.n][0] && S.md >= QS[q.n][1]))
  )
    qOffer();
}
// Contenu caché.
function qWin() {
  nbUnlock();
  S.q.s = 'x';
  S.q.w = 1;
  nbS();
  mail(
    QZ + 'You accepted everything',
    'Few people would have obeyed to the end. You have earned the right to know a secret: a spherical arena, two holes, one ball and a single winner. On evenings when your team isn\'t playing, come along. — A friend',
  );
  mail(
    'New access: ' + NB,
    'A new “' +
      NB +
      '” tab has appeared in the Club menu. The rules and the tutorial are there. Good luck, champion.',
  );
  V.nbNew = 1;
}
// Contenu caché.
function nbNext() {
  const n = nbS();
  if (!n.nx) {
    const r = n.k % 3;
    if (r == 0)
      n.ops = NBOP.slice()
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
    n.nx = {
      n: n.ops[r],
      o: Math.min(92, Math.round(54 + S.season * 2 + r * 7 + Math.random() * 8)),
      v: Math.random() < 0.5 ? 'R' : 'O',
    };
  }
  return n.nx;
}
// Contenu caché.
function nbGo() {
  V.tab = 'nb';
  nbNext();
  save();
  render();
}
// Contenu caché.
function nbPick(i) {
  const p = me().sq[i];
  if (!p || p.inj) return;
  const n = nbS(),
    x = nbNext();
  // Tenue de l'adversaire : couleurs fixes tirées de son nom (joueurs de l'ombre, sans club).
  const OPK = [['#1b1b22', '#ff4d4d'], ['#2b0f3a', '#c86bff'], ['#0d2a2a', '#39e6c8'], ['#3a2a0a', '#ffb21f'], ['#0a1f3d', '#ff5fa2'], ['#262626', '#9cff3a']];
  let hs = 0;
  for (const ch of x.n) hs = (hs * 31 + ch.charCodeAt(0)) % 9973;
  const k = OPK[hs % OPK.length];
  V.nd = {
    p,
    op: { n: x.n, o: x.o, a: k[0], b: k[1], num: 1 + (hs % 98) },
    sc: [0, 0],
    r: 0,
    done: 0,
    fl: 0,
    rd: n.k % 3,
    hurt: 0,
    key: Date.now(),
  };
  render();
}
// Contenu caché.
function nbFin(d) {
  const n = nbS(),
    rd = d.rd;
  d.p.e = Math.max(30, d.p.e - d.r * 2 - d.fl * 3);
  if (d.hurt) d.p.inj = 2;
  if (d.win) {
    n.w++;
    tx('Night winnings', 300 * (rd + 1) + (rd == 2 ? 1200 : 0));
    if (rd == 2) {
      n.t++;
      S.ach = S.ach || {};
      S.ach.nbm = 1;
      unlock('bl_nbw', 'Ball: Master of ' + NB, 'ball');
      mail('Master of ' + NB, 'You win the tournament: you remain master of the arena.');
    }
    n.k++;
  } else {
    n.l++;
    n.k = (Math.floor(n.k / 3) + 1) * 3;
  }
  n.nx = null;
  save();
}
// Contenu caché.
function nbEnd() {
  V.nd = null;
  save();
  render();
}
// Contenu caché : écran.
function nbView() {
  if (!NBU()) return '';
  const n = nbS(),
    e = nextEv(),
    due = n.k < 6 && S.day >= dN(n.k),
    RD = ['Quarter-final', 'Semi-final', 'Final'];
  HELP.nb =
    'Real-time 1-on-1 duel in a closed hall, played with a controller, keyboard or touch. First to 3 goals wins. Anything goes: tackles, lobs, feints, bank shots. Obstacles rise from the floor during the match.';
  let h = `<div class="card nbh"><img class="nbl" src="${LGN}" alt="${NB}"><div><b style="font-size:18px">${NB}</b> ${hp('nb')}<div class="mu">Real-time 1-on-1 duel · closed hall · two holes · anything goes</div><div class="mu">Record: ${n.w} wins · ${n.l} defeats · ${n.t} tournament${n.t > 1 ? 's' : ''} won${n.t > 1 ? 's' : ''}</div></div></div>`;
  const d = V.nd;
  if (d && !d.done) {
    // Le duel se joue dans la salle, posée sur cet emplacement (même principe que Galactik Cartes).
    h += `<div class="tcgw"><div id="arSlot" class="tcgslot"><div class="mu">Opening the hall…</div></div></div>`;
    n.seen = 1;
    return h;
  } else if (d) {
    const S2 = d.st || { shots: [0, 0], saves: [0, 0], tackles: [0, 0], fouls: [0, 0] },
      row = (l, k) => `<tr><td>${l}</td><td style="text-align:center"><b>${S2[k][0]}</b></td><td style="text-align:center"><b>${S2[k][1]}</b></td></tr>`;
    h += `<div class="card"><div class="mu" style="text-align:center">${RD[d.rd]}</div><div class="score">${d.sc[0]} - ${d.sc[1]}</div><div style="text-align:center"><b>${d.p.n}</b> against <b>${d.op.n} ${FIC}</b> <span class="mu">(rating ${d.op.o})</span></div><div style="text-align:center;margin:10px 0"><b>${d.win ? 'Victory! You remain master of the arena.' : 'Defeat. You are knocked out of this tournament.'}</b>${d.hurt ? `<div class="mu">${d.p.n} got injured during the duel.</div>` : ''}</div><table style="margin:0 auto 10px;border-spacing:14px 4px"><tr><td></td><td class="mu">You</td><td class="mu">Opp.</td></tr>${row('Shots', 'shots')}${row('Saves', 'saves')}${row('Successful tackles', 'tackles')}${row('Knockdowns', 'fouls')}</table><button class="p" onclick="nbEnd()">Continue</button></div>`;
  } else if (due) {
    const x = nbNext(),
      t = me();
    h +=
      `<div class="card"><b>🌑 ${RD[n.k % 3]}</b><div class="mu">Opponent: <b>${x.n} ${FIC}</b> · rating ${x.o}</div><div class="mu" style="margin-top:6px">Choose your champion from the squad: you control him. His attack boosts his shots, his defence his tackles, and his current energy is his energy at the start of the duel. His fatigue and injuries count for your team.</div></div><div class="card"><div class="pg">` +
      t.sq
        .map((p, i) => [p, i])
        .filter(([p]) => !p.inj)
        .sort((a, b) => b[0].o - a[0].o)
        .slice(0, 10)
        .map(([p, i]) => pc(p, '', `nbPick(${i})`, `<div><b>Att ${NBA(p)} · Def ${NBD(p)}</b></div>`))
        .join('') +
      `</div></div>`;
  } else
    h += `<div class="card">${n.k < 6 ? `Next evening: <b>${fmtDay(dN(n.k))}</b> · ${RD[n.k % 3]} of the tournament ${Math.floor(n.k / 3) + 1}.` : n.k >= 6 ? 'No more evenings this season. See you next time.' : 'Evenings take place on days when your team has no match.'}<div class="ctl" style="margin-top:8px">${due ? '' : ''}</div></div>`;
  h += `<div class="card"><b>Rules</b><div class="mu" style="margin-top:4px;line-height:1.6">A closed hall, a ball, two holes in the walls: those are the goals. No passes, no Flux. The ball bounces off the walls and ceiling, and obstacles rise from the floor during the match. Anything goes: a tackle that sweeps the opponent knocks him down and frees the ball (each knockdown you suffer can injure your champion). First to 3 goals. The winner stays “master” and the loser is knocked out. Each tournament has three duels: quarter, semi, final.<br><b>Controls</b> · controller: left stick to run and aim, A to shoot (hold to charge) or tackle, Y for the lob, B or X for the feint, triggers to sprint, right stick for spin · keyboard: WASD (ZQSD) or arrows, Space, I, K, Shift, J and L · touch: on-screen joystick and buttons.</div></div>`;
  n.seen = 1;
  return h;
}

// ======================================================================
// PRÉSENTATIONS DES CLUBS ET DES PLANÈTES (textes)
// ======================================================================
// Texte de présentation de chaque club. Pour modifier une présentation, éditer le texte ici.
const BIO = {
  'Snow Kids': [
    'Akillian',
    'Hailing from the ice, the Snow Kids grew up on a planet where every training session takes place in a blizzard. A young, fast and close-knit team, they dream of proving that courage beats raw talent.',
  ],
  Shadows: [
    'Ombra',
    'From Ombra, a world plunged into almost permanent night, the Shadows play in the dark and strike without warning. Their ambition: topple the favourites and impose their law on the league.',
  ],
  'Team Paradisia': [
    'Paradisia',
    'From a garden planet where all is harmony, Team Paradisia relies on technique, teamwork and elegance. Their dream: to win in style, without ever giving up their values.',
  ],
  Lightnings: [
    'Xzion',
    'On Xzion, storms are part of daily life. The Lightnings inherited that energy: electric play, lightning counter-attacks and a thirst for victory that never fades.',
  ],
  Wambas: [
    'Wamba Prime',
    'The Wambas come from a tropical planet where football is a party. Unpredictable and generous players, they want to surprise the galaxy and prove you can win with a smile.',
  ],
  Rykers: [
    'Unadar',
    'Forged on Unadar, a world of rock and volcanoes, the Rykers are tough and fearsome in duels. Their ambition: build a wall that nobody will get past.',
  ],
  Xenons: [
    'Xenon Archipelago',
    'The Xenons are the children of a wild and mysterious archipelago. Agile and elusive, they baffle their opponents and dream of making their mark among the league\'s great teams.',
  ],
  'Tigres Rouges': [
    'Akillian',
    'The Tigres Rouges wanted to found a new reign of football on Akillian, completely changing its style and colours. Artegor Nexus agreed to go with them, seeing a chance to make a lot of money and create something new. Beaten by the Snow Kids, they are no longer allowed to represent Akillian: they are now just a private team. Deprived of the Breath of Akillian, they make up for it with cybernetic boots that at times boost their speed, agility and shooting. Nobody knows why they wear helmets. From season 2, the Breath of Akillian finally awakens in them.',
  ],
  Pirates: [
    'Pirates',
    'A team of space buccaneers with no fixed planet, the Pirates play with no apparent rules. Cunning and opportunistic, they are after glory, and the loot that comes with it.',
  ],
  Elektras: [
    'Hektonïa',
    'On Hektonïa, everything runs on pure energy, and the Elektras never run short of it. A modern, lively team, they want to dominate through speed, precision and relentless pressing.',
  ],
  Cyclopes: [
    'Cyclopia',
    'The Cyclopes come from Cyclopia, a world where you never take your eyes off the target. Disciplined and patient, they wait for the gap to strike and dream of a first major title.',
  ],
  Technodroids: [
    'Technoïd',
    'From Technoïd, these machine-players apply perfectly oiled systems. Their ambition: prove that rigour and the science of the game can beat instinct.',
  ],
  'Vortex': [
    'Kaldor',
    'Created for this game, Vortex comes from a planet crossed by belts of permanent cyclones, where the Kaldorians live in cities clinging to cliffs. Almost human, they have grey-green skin marked with natural spirals, amber eyes protected by a second transparent eyelid and, sometimes, a crest of fine feathers instead of hair. Like flocks of starlings swirling in a single movement, they play as a block, in a whirlwind: this is the Vortex Synergy. Long ignored by the major leagues, they want a seat at the top table.',
  ],
  'Comet': [
    'Vega',
    'Created for this game, Comet comes from a planet orbiting a pair of stars on a very stretched orbit: a few months of blinding light, then a very long night of dust. The Vegians, tall and slender, have translucent skin, lilac to midnight blue, dotted with golden points of light like constellations, and fine filament hair that glows at the tips, the “comet tail”. They store light by day and release it at night: slow starters, devastating at the end of matches (Last Breath). Each child bears the name of the comet that passed on the day of their birth.',
  ],
  Quasars: [
    'Hélion',
    'Created for this game, the Quasars come from Hélion, the lukewarm remains of a collapsed star, crossed by veins of energy that glow at night. Dark skin streaked with glowing lines, pupil-less eyes: they play soberly, build up energy, then release it all at once at the end of the match.',
  ],
  Titans: [
    'Kéthros',
    'Created for this game, the Titans come from Kéthros, a planet three times heavier than normal. Stocky, dense and almost tireless, they lock down the game with a crushing defensive block and slow down anything that approaches their goal.',
  ],
  Echoes: [
    'Lyrrhia',
    'Created for this game, the Echoes come from Lyrrhia, a planet of sound crystals where every city is a giant instrument. Tall, slender and with exceptional hearing, they sense their teammates without looking: no stars, but nobody plays together as well.',
  ],
  Mirage: [
    'Sahélis',
    'Created for this game, Mirage comes from Sahélis, a desert world where the scorching air distorts everything. Long, lean and agile, they win by fooling the opponent: their feints and illusory doubles drive defences wild.',
  ],
  Nocturnes: [
    'Ombra',
    'Created for this game, the Nocturnes come from Ombra, like the Shadows, but from the underground cities they have never left. Pale skin, large eyes made for the gloom, they share their neighbours\' Shadow Smog and blame the Shadows for selling their world to the stadium lights.',
  ],
  Cumulus: [
    'Xzion',
    'Created for this game, the Cumulus come from the cloud plateaus of Xzion, where storms are born. Tall, with grey-blue eyes that crackle with sparks, they share the Lightnings\' Thunder but play the patient storm: they build up, then burst.',
  ],
  Magmas: [
    'Unadar',
    'Created for this game, the Magmas come from the active volcanoes of Unadar, beneath the wall of the Rykers whose Rock Wall they share. Stocky, their skin streaked with orange veins, they wear opponents down, and an old family feud pits them against the Rykers over the legacy of the great crater.',
  ],
};
// Texte de présentation de chaque planète.
const PBIO = {
  Akillian:
    'A planet of snow and ice, Akillian fields a young and determined national team. Used to extreme conditions, it relies on heart and solidarity to challenge the great nations of the Cup.',
  Ombra:
    'A world plunged into gloom, Ombra sends a dark and fearsome national team to the Cup. Discreet in the group stage, it shows its true face in decisive moments and is aiming for a first galactic crown.',
  Paradisia:
    'A planet of harmony and gentle technology, Paradisia presents a national team with a light, collective game. Its pride: win over the crowd while going as far as possible in the tournament.',
  Xzion:
    'A land of storms and energy, Xzion is one of the great nations of the Cup. Its electric, attacking national team plays every edition for the title and is never satisfied with a runner-up spot.',
  'Wamba Prime':
    'A tropical planet where football is a party, Wamba Prime sends a joyful and unpredictable national team. Proud outsiders, they dream of springing a surprise and getting the whole tournament dancing.',
  Unadar:
    'A world of rock and volcanoes, Unadar builds a sturdy national team, made for duels. Not spectacular but hard to beat, it wants to prevail through rigour and stamina.',
  'Xenon Archipelago': 'Wild and mysterious, the Xenon Archipelago fields agile and elusive players. Its national team loves surprising opponents on the counter and aims to establish itself for good among the nations that matter.',
  Pirates:
    'With no real homeland, the Pirates national team brings together adventurers from all walks of life. Unpredictable and opportunistic, it plays the Cup like an expedition: seek glory and leave nothing behind.',
  Hektonïa:
    'A planet of pure energy, Hektonïa presents a fast and intense national team. Its relentless pressing wears opponents out, and it hopes to turn that speed into a first great performance.',
  Cyclopia:
    'A world where the target is always in sight, Cyclopia fields a patient and disciplined national team. It waits for the gap to strike and dreams of a first great result in the Cup.',
  Technoïd:
    'A planet of science and mechanics, Technoïd sends a national team that runs like clockwork. Its ambition: show that preparation and rigour can bring the greatest nations to their knees.',
  Vega: 'A fictional planet on a stretched orbit around two stars, Vega alternates months of blinding light with a long night of dust. Its translucent people, dotted with points of light, store light by day and spend it at night: its national team is devastating at the end of matches but inconsistent. A rising nation, it wants to leave a bright trail in the Cup.',
  Kaldor:
    'A fictional planet crossed by permanent cyclones, Kaldor is home to cities clinging to cliffs. Its almost human inhabitants have skin marked with spirals and eyes protected from the wind; used to moving as a flock, they play like a whirlwind. On the rise, the national team comes to challenge the established order and claim a seat at the top table.',
  Ysolde:
    'A fictional, discreet and distant planet, Ysolde takes its first steps into the light with a fearless national team. With no pressure and no label, it comes to write its own legend.',
};
// Équipes de la série (noms officiels).
const CANON = [
    'Snow Kids',
    'Shadows',
    'Team Paradisia',
    'Lightnings',
    'Wambas',
    'Rykers',
    'Xenons',
    'Tigres Rouges',
    'Pirates',
    'Elektras',
    'Cyclopes',
    'Technodroids',
    'Akillian',
    'Ombra',
    'Paradisia',
    'Xzion',
    'Wamba Prime',
    'Unadar',
    'Xenon Archipelago',
    'Hektonïa',
    'Cyclopia',
    'Technoïd',
  ],
  FICT = { includes: (n) => !CANON.includes(n) },
  FIC = '<i class="fic" title="Fictional content, invented for this game (not in the series)">✦</i>',
  fp = (p) => (p.c ? '' : ' ' + FIC),
  ft = (n) => (FICT.includes(n) ? ' ' + FIC : '');
// Postes (gardien, défenseur, milieu, attaquant), formations possibles (FORM) et mentalités
// (MENT). Pour ajouter une formation : l'ajouter dans FORM.
const POS = ['GK', 'DEF', 'MID', 'ATT'],
  // Toutes les répartitions possibles des 6 joueurs de champ (défense-milieu-attaque) devant le gardien.
  FORM = (() => {
    // Au moins 1 joueur et au plus 3 par poste (défense, milieu, attaque) : 7 formations possibles.
    const F = { '2-3-1': [1, 2, 3, 1], '2-2-2': [1, 2, 2, 2], '3-2-1': [1, 3, 2, 1] };
    for (let d = 3; d >= 1; d--) for (let m = 3; m >= 1; m--) { const a = 6 - d - m; if (a >= 1 && a <= 3) F[d + '-' + m + '-' + a] ||= [1, d, m, a]; }
    return F;
  })(),
  MENT = ['Defensive', 'Balanced', 'Attacking'];
// Table de correspondance entre noms d'équipes.
// POUVOIRS SPÉCIAUX DE CHAQUE ÉQUIPE (Fluide) : nom, description et effet. Modifier ici pour
// changer un pouvoir.
// Part des actions où le fluide contourne la construction du jeu (téléportation, paralysie, bulles...) et mène droit à la frappe.
// Couleur de l'aura de chaque fluide (traînées bleues du Souffle, boue du Smog, éclairs blancs, bulles bleues...).
const FXV = { breath: '#4fb8ff', multi: '#b78bff', smog: '#16101e', ionic: '#ffffff', metalcry: '#ffe14d', furnace: '#3cff6a', agile: '#ff9a2e', bubble: '#59c8ff', confuse: '#4dff9a' };
const FXB = { chance: 1, mirage: 0.85, smog: 0.5, ionic: 0.7, metalcry: 0.6, furnace: 0.35, agile: 0.45, confuse: 0.45, bubble: 0.5, breath: 0.2, multi: 0.3 };
let FX = {
  'Snow Kids': { t: 'a', k: 'breath', n: 'Breath of Akillian', d: 'First-class Flux: far more powerful shots and boundless energy, the team\'s fatigue fades away.' },
  Shadows: { t: 'a', k: 'smog', n: 'Smog', d: 'Third-class Flux: increased strength and teleportation that gets round the defence.' },
  'Team Paradisia': {
    t: 'a',
    k: 'multi',
    n: 'Multiflux',
    d: 'Synthetic Flux reserved for cyborgs: it has the powers of the Breath (far more powerful shots, energy that regenerates), plus attacks that go straight to a shot more often.',
  },
  Lightnings: { t: 'a', k: 'ionic', n: 'Ionic Wave', d: 'Third-class Flux: teleportation in white flashes, the defence is outwitted.' },
  Wambas: { t: 'a', k: 'agile', n: 'Spirit of Ibo', d: 'First-class Flux: extraordinary agility, surprising dribbles and shots.' },
  Rykers: { t: 'a', k: 'metalcry', n: 'Metal Scream', d: 'Second-class Flux: electric waves paralyse the opponent, defence and goalkeeper frozen.' },
  Xenons: { t: 'a', k: 'furnace', n: 'The Furnace', d: 'Third-class Flux: incredible speed, physical strength and a sticky substance that blocks defenders.' },
  'Tigres Rouges': {
    t: 'a',
    k: 'boots',
    n: 'Cybernetic boots',
    d: 'No Flux: from time to time, increased speed and agility, with more accurate and more powerful shots. From season 2, they master the Breath of Akillian.',
  },
  Pirates: { t: 'n', k: 'none', n: 'No Flux', d: 'Without a Flux, the Pirates make up for it with rage, physicality and stamina.' }, // aucun pouvoir en match
  Elektras: { t: 'a', k: 'bubble', n: 'Hektonïa Wave', d: 'Second-class Flux: bubbles that let you glide, jump very high and trap the ball.' },
  Cyclopes: { t: 'a', k: 'confuse', n: 'Brainwave', d: 'Second-class Flux: green circles sow confusion in the targeted person.' },
  Nocturnes: { t: 'a', k: 'smog', n: 'Smog', d: 'Third-class Flux: increased strength and teleportation that gets round the defence.' },
  Cumulus: { t: 'a', k: 'ionic', n: 'Ionic Wave', d: 'Third-class Flux: teleportation in white flashes, the defence is outwitted.' },
  Magmas: { t: 'a', k: 'metalcry', n: 'Metal Scream', d: 'Second-class Flux: electric waves paralyse the opponent, defence and goalkeeper frozen.' },
  Quasars: { t: 'a', k: 'surge', n: 'Stellar eruption', d: 'The further the match goes, the more devastating the shot: the stored energy is released mostly at the end of the game.' },
  Titans: { t: 'd', k: 'weight', n: 'Weight of the world', d: 'In defence, weighs down the opposing move: the attack gets bogged down and cannot succeed.' },
  Echoes: { t: 's', k: 'harmony', n: 'Harmony', d: 'After a goal, the whole choir rises a tone: the whole team plays better for several minutes.' },
  Mirage: { t: 'a', k: 'mirage', n: 'Mirage', d: 'An illusory double fools the defence: the chance is created almost for sure.' },
  'Vortex': {
    t: 'a',
    k: 'sync',
    n: 'Vortex Synergy',
    d: 'Bonus proportional to superiority in midfield.',
  },
  Technodroids: {
    t: 'a',
    k: 'calc',
    n: 'Perfect calculation',
    d: 'Shot with a guaranteed 45% success rate, no variance.',
  },
  'Comet': {
    t: 'a',
    k: 'late',
    n: 'Last Breath',
    d: 'Fearsome at the end of matches (after the 70th minute).',
  },
};
// Liste d'équipes de la League.
let TL = T;
// Copies de sauvegarde des données d'origine (avant les mods de l'éditeur).
const T0 = JSON.parse(JSON.stringify(T)),
  FX0 = JSON.parse(JSON.stringify(FX)),
  BR = {};
Object.values(FX).forEach((f) => (BR[f.k] = f));
// Ancien pouvoir des Pirates, gardé pour les équipes créées dans l'éditeur qui l'utilisent.
BR.steal = BR.steal || { t: 'd', k: 'steal', n: 'Flux theft', d: 'In defence, steals the ball and counter-attacks.' };
BR.aura = {
  t: 'a',
  k: 'aura',
  n: 'Mukīru no ōra',
  d: 'Aura: for a few minutes, the pass success rate between the team\'s players rises to at least 90%, which multiplies the attacks.',
};
// Modifications venant de l'éditeur de mods.
let X = {},
  MOD = { teams: [] };
// Applique les équipes créées dans l'éditeur de mods aux données du jeu.
// FICHIERS DU DOSSIER « mods » : chaque fichier .json listé dans mods/index.json apporte des équipes, qui
// rejoignent le choix des clubs d'une nouvelle carrière. FMOD = équipes lues dans ces fichiers ;
// FMN = [nom du fichier, nombre d'équipes (−1 si illisible)].
let FMOD = [],
  FMN = [];
// Nettoie une équipe lue dans un fichier (le fichier peut venir de n'importe qui : on n'accepte que des données simples).
function fmClean(t, f) {
  const tx = (v, n) => String(v == null ? '' : v).replace(/[<>"`\\$]/g, '').replace(/'/g, '’').slice(0, n);
  if (!t || typeof t != 'object' || !tx(t.name, 30).trim()) return null;
  const pl = (Array.isArray(t.pl) ? t.pl : [])
    .slice(0, 30)
    .filter((p) => p && tx(p.n, 30).trim() && POS.includes(p.p))
    .map((p) => ({ n: tx(p.n, 30), p: p.p, o: Math.max(30, Math.min(99, +p.o || 50)), f: Math.max(0, Math.min(100, +p.f || 50)), og: tx(p.og, 30) || undefined }));
  const col = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
  return {
    name: tx(t.name, 30).trim(),
    l: Math.max(1, Math.min(20, +t.l || 10)),
    em: tx(t.em, 80) || '🏟️',
    k: tx(t.k, 20),
    fn: tx(t.fn, 40),
    fd: tx(t.fd, 200),
    c1: col(t.c1),
    c2: col(t.c2),
    pl,
    _f: f,
  };
}
// Lit mods/index.json puis chaque fichier de mod. Sans effet si le jeu est ouvert depuis un fichier local.
function loadFileMods() {
  if (!/^https?:/.test(location.protocol)) return Promise.resolve();
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  return get('mods/index.json')
    .then((ix) => {
      const L = ix && Array.isArray(ix.mods) ? ix.mods.filter((f) => typeof f == 'string' && /^[\w .()-]+\.json$/i.test(f) && f != 'index.json').slice(0, 30) : [];
      return Promise.all(L.map((f) => get('mods/' + encodeURIComponent(f)).then((j) => [f, j])));
    })
    .then((res) => {
      const F = [],
        N = [];
      res.forEach(([f, j]) => {
        const L = j && Array.isArray(j.teams) ? j.teams.map((t) => fmClean(t, f)).filter(Boolean) : null;
        N.push([f, L ? L.length : -1]);
        if (L) L.forEach((t) => F.push(t));
      });
      if (JSON.stringify(F) == JSON.stringify(FMOD) && !V.fmp) return;
      FMOD = F;
      FMN = N;
      applyMod();
      if (V.fmp) {
        V.fmp = 0;
        try {
          S = hyd(JSON.parse(localStorage.getItem('gm6')));
          mkSync();
          useT();
          natSyncAll();
          if (!S.teams.every((t) => FX[t.name])) S = null;
        } catch (e) {
          S = null;
        }
      }
      render();
    })
    .catch(() => {
      V.fmp = 0;
    });
}
// Enregistre dans un fichier .json les équipes créées dans l'éditeur (à placer dans le dossier « mods »).
function modDl() {
  const nm = 'mon-mod.json';
  svFile(nm, JSON.stringify({ gfm: 'mod', nom: 'My mod', teams: MOD.teams }, null, 1)).then((q) => {
    V.note = q == 1 ? 'File “mon-mod.json” ready: import it on another device with “Import a teams file”.' : q == 0 ? 'Export cancelled.' : 'Export not possible in this browser.';
    render();
  });
}
// Importe un fichier d'équipes : ajoute (ou remplace par nom) sans effacer les équipes existantes.
function modImp(el) {
  const f = el.files && el.files[0];
  el.value = '';
  if (!f) return;
  const end = (m) => {
    V.note = m;
    render();
  };
  if (f.size > 1e6) return end('File too large.');
  if (!/\.json$/i.test(f.name || '')) return end('File rejected: choose a .json teams file.');
  const rd = new FileReader();
  rd.onload = (e) => {
    let j;
    try {
      j = JSON.parse(e.target.result);
    } catch (x) {
      return end('Unreadable file: this is not a teams file.');
    }
    const L = (j && Array.isArray(j.teams) ? j.teams : []).map((t) => fmClean(t)).filter(Boolean).slice(0, 60);
    if (!L.length) return end('No team found in this file.');
    L.forEach((t) => {
      delete t._f;
      const i = MOD.teams.findIndex((x) => x.name == t.name);
      if (i >= 0) MOD.teams[i] = t;
      else MOD.teams.push(t);
    });
    sv();
    applyMod();
    end(L.length + ' team' + (L.length > 1 ? 's' : '') + ' imported' + (L.length > 1 ? 's' : '') + ' : ' + L.map((t) => t.name).join(', ') + '.');
  };
  rd.onerror = () => end('Could not read the file.');
  rd.readAsText(f);
}
function applyMod() {
  Object.keys(PAL).forEach((k) => {
    if (PAL0[k]) PAL[k] = PAL0[k].slice();
    else delete PAL[k];
  });
  T = TL = JSON.parse(JSON.stringify(T0));
  FX = JSON.parse(JSON.stringify(FX0));
  X = {};
  FMOD.filter((m) => !MOD.teams.some((x) => x.name == m.name))
    .concat(MOD.teams)
    .forEach((m) => {
    const i = T.findIndex((t) => t[0] == m.name),
      r = [m.name, m.l, m.em || '🏟️'];
    if (i >= 0) T[i] = r;
    else T.push(r);
    const b = BR[m.k] || BR.smog;
    FX[m.name] = { t: b.t, k: b.k, n: m.fn || b.n, d: m.fd || b.d };
    if (m.c1 && m.c2) PAL[m.name] = [m.c1, m.c2];
    if (m.pl && m.pl.length)
      X[m.name] = m.pl.map((p) => ({ n: p.n, p: p.p, o: p.o, f: p.f || 50, g: 0, c: 0, og: p.og || m.name }));
  });
  addNatFX();
  // Clubs de la Ligue à divisions : Fluide, couleurs, ballon et police hérités de leur planète.
  lgInherit();
  useT();
}
// Renvoie la liste des postes d'une formation (ex. 2-3-1 → DEF, DEF, MID, MID, MID, ATT).
const slots = (f) => FORM[f].flatMap((n, i) => Array(n).fill(POS[i]));
// S = LA PARTIE EN COURS (équipes, argent, calendrier…). V = L'ÉTAT DE L'ÉCRAN (onglet affiché,
// fenêtres ouvertes…). Ce sont les deux variables les plus importantes du jeu.
let S,
  V = { menu: 1, tab: 'ov', sel: null, m: null, sub: 3, sp: ST.sp, iv: null };
// Raccourci : renvoie l'élément de la page qui a cet identifiant.
const $ = (id) => document.getElementById(id);
// Générateur de hasard reproductible (même graine = mêmes résultats). Sert aux calendriers et aux
// effectifs de départ.
function rng(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
// Crée un calendrier de championnat (chaque équipe rencontre toutes les autres).
function sched(n) {
  const a = [...Array(n).keys()];
  if (n % 2) a.push(-1);
  const R = [];
  for (let r = 0; r < a.length - 1; r++) {
    const m = [];
    for (let i = 0; i < a.length / 2; i++) {
      const h = a[i],
        b = a[a.length - 1 - i];
      if (h >= 0 && b >= 0) m.push(r % 2 ? [b, h] : [h, b]);
    }
    R.push(m);
    a.splice(1, 0, a.pop());
  }
  return R.concat(R.map((m) => m.map(([h, b]) => [b, h])));
}
// CRÉE UNE NOUVELLE PARTIE : équipes, joueurs, calendrier, argent de départ, mails de bienvenue.
function init(ti, mode, ni) {
  // Les nouvelles équipes jouables sont choisies avec un numéro à partir de 100 : elles rejoignent alors la Ligue dès la saison 1.
  const NJ = ti >= 100 ? ti - 100 : -1;
  if (NJ >= 0) ti = T.length;
  const r = rng(7),
    used = new Set([
      ...Object.values(C)
        .flat()
        .map((x) => x[0]),
      ...Object.values(X)
        .flat()
        .map((p) => p.n),
    ]);
  const A =
      'Kael Nyra Draven Vex Zane Iris Orin Juno Rex Mira Tovi Wren Sable Cobalt Nova Bolt Kaya Zulu Quill Opal Ravel Soren Talia Ulric Varek Xara Yara Aeon Brix'.split(
        ' ',
      ),
    B =
      'Voss Ison Korr Nyx Tesh Anaya Chrome Reyes Kaidon Corrin Mbeki Renna Fessler Uhrik Ilarion Ferrat Sacha Talon Vray Aurin Delune Kell Vireth Kandor Vantor Doyle Fenn Kestrel Marlowe Storm'.split(
        ' ',
      );
  const nm = () => {
    let n;
    do n = A[(r() * A.length) | 0] + ' ' + B[(r() * B.length) | 0];
    while (used.has(n));
    used.add(n);
    return n;
  };
  S = {
    t: ti,
    md: 0,
    day: 0,
    df: V.df ?? 1,
    season: 1,
    res: [],
    evt: V.evt !== 0,
    tcg: V.tcg !== 0 ? { on: 1 } : null,
    mkl: { st: 'wait', ws: 1, wm: 3 },
    cash: 5000,
    staff: { c: 1, k: 1, a: 1, y: 1 },
    cup: null,
    mail: [],
    conf: 50,
    sp: 0,
    st: 1,
    tk: 10,
    mer: { ma: 0, ec: 0, mu: 0, po: 0 },
    sps: [],
    fn: {},
    tx: [],
    fh: [],
    hist: [],
    form: '',
    fx: [],
    teams: T.map(([name, l, em]) => {
      // Clubs déjà dessinés à la main (Quasars, Nocturnes…) : effectif fixe.
      const nw = NEWT.find((x) => x.n == name);
      if (nw) {
        const t = mkNewTeam(nw, 0);
        delete t.fr;
        return t;
      }
      const lc = LGI[name],
        dv = lc ? lc.dv : DVN,
        q = DVQ[dv];
      let base = 48 + l * 1.4,
        sq = [],
        c = (C[name] || []).slice();
      // Composition selon la formation du club : 2 gardiens, puis défenseurs, milieux et attaquants.
      const fm = FORM[(lc && lc.f) || '2-3-1'] || [1, 2, 3, 1],
        nb = [2, fm[1] + 1, fm[2] + 1, fm[3] + 1];
      nb[1 + [fm[1], fm[2], fm[3]].indexOf(Math.max(fm[1], fm[2], fm[3]))]++;
      // Étrangers : au plus le quota de la division (joueurs venus de clubs d'autres planètes).
      const others = LG_CLUBS.filter((x) => lc && x.pl != lc.pl),
        nf = Math.floor(r() * (q + 1));
      let fi = 0;
      [
        ['GK', nb[0]],
        ['DEF', nb[1]],
        ['MID', nb[2]],
        ['ATT', nb[3]],
      ].forEach(([p, k]) => {
        for (let j = 0; j < k; j++) {
          const ci = c.findIndex((x) => x[1] == p);
          if (ci >= 0) {
            const x = c.splice(ci, 1)[0];
            sq.push({
              n: x[0],
              p,
              o: Math.round(base + (x[2] - 72) * 0.9),
              e: 100,
              f: (70 + r() * 30) | 0,
              g: 0,
              c: 1,
              og: name,
            });
          } else {
            const fo = fi < nf && others.length && r() < 0.35 ? others[(r() * others.length) | 0].n : null;
            if (fo) fi++;
            // Nom dans la langue de la planète d'origine du joueur (js/noms.js).
            const nn = nomGen(planet(fo || name), used, r);
            sq.push({
              n: nn.n,
              g_: nn.g,
              p,
              o: Math.round(base - 6 + r() * 14 - (j > 1 ? 4 : 0)),
              e: 100,
              f: (30 + r() * 60) | 0,
              g: 0,
              og: fo || name,
            });
          }
        }
      });
      if (X[name] && X[name].length >= 11) sq = X[name].map((p) => ({ ...p, e: 100 }));
      const t = { name, em, sq, form: (lc && lc.f) || '2-3-1', m: 1, lu: [], pts: 0, pl: 0, gf: 0, ga: 0, w: 0, d: 0, l: 0 };
      autoLU(t);
      return t;
    }),
  };
  // Divisions, licences des clubs IA, quotas d'étrangers des effectifs dessinés à la main.
  S.teams.forEach((t) => {
    const lc = LGI[t.name];
    t.dv = lc ? lc.dv : DVN;
    lgAiInit(t);
    let ex = lgFgN(t) - lgQuota(t);
    if (ex > 0)
      t.sq.forEach((p) => {
        if (ex > 0 && lgFor(p, t)) {
          p.og = t.name;
          ex--;
        }
      });
  });
  // Chaque équipe démarre avec sa propre formation (mélange fixe, réparties sur les 7 formations).
  {
    const ks = Object.keys(FORM),
      rr = rng((Math.random() * 1e9) | 0),
      o = ks.slice().sort(() => rr() - 0.5);
    S.teams.forEach((t, i) => {
      const lc = LGI[t.name];
      t.form = (lc && lc.f) || o[i % o.length];
      autoLU(t);
      if (i !== ti) {
        aiTac(t, rr);
        // Style de jeu propre au club (pour varier les adversaires).
        if (lc && lc.s && TSTY[lc.s]) {
          const st = TSTY[lc.s];
          t.sty = lc.s;
          t.ti = Object.assign({}, st.s);
          t.m = st.m;
          t.pr = st.pr;
        }
      }
    });
  }
  // Point de départ : division du club, ou Ligue Académie si le joueur repart d'en bas.
  if (V.dv0 == 'bas') lgStartLow(ti);
  S.fx = lgSched();
  S.teams.forEach((t) =>
    t.sq.forEach((p) => {
      if (!p.og) {
        p.og = !p.c && Math.random() < 0.2 ? T[(Math.random() * T.length) | 0][0] : t.name;
        if (p.og != t.name) {
          p.cp = p.cp || {};
          p.cp[t.name] = 100;
        }
      }
    }),
  );
  S.df = V.df ?? 1;
  S.teams.forEach((t, i) => {
    if (i != ti)
      t.sq.forEach((p) => {
        p.o = Math.max(35, Math.min(95, p.o + [-2, 0, 2][S.df]));
      });
  });
  S.mkt = mkt();
  S.free = {};
  welcome(ti);
  S.mode = mode || 'L';
  S.ctx = 'L';
  S.alt = null;
  if (S.mode != 'L') {
    natFillAll();
    const n2 =
        ni != null
          ? ni
          : Math.max(
              0,
              TN.findIndex((x) => planet(x[0]) == planet((T[ti] || [S.teams[ti].name])[0])),
            ),
      NC = buildNat(n2);
    if (S.mode == 'D') {
      S.alt = NC;
      mail(
        'National team: ' + TN[n2][0],
        'On top of your club, the federation of ' +
          planet(TN[n2][0]) +
          ' entrusts you with its national team for the Galactik Cup (groups, then knockout stage; goal: top 2 of your group). Switch between your two teams with the “Go to the Cup” button in the menu.',
      );
    } else {
      S.alt = {};
      CF.forEach((k) => (S.alt[k] = S[k]));
      CF.forEach((k) => (S[k] = NC[k]));
      S.ctx = 'C';
      useT();
      natSyncAll();
      S.mkt = mkt();
      S.mail = [];
      welcomeN(n2);
    }
  }
  V.tab = 'ov';
  try {
    if (!localStorage.getItem('gmtour')) {
      V.tour = 0;
      NQ.length = 0; // pas de notification par-dessus la visite guidée
      document.querySelectorAll('.mtoast').forEach((e) => e.classList.remove('on'));
    }
  } catch (e) {}
  V.mc = V.cr && V.cr.mc ? { ...V.cr.mc, pre: 1 } : mcNew();
  V.cr = null;
  V.mc.n = 1;
  if (V.mc.pre && V.mc.bg) mcOk();
  else save();
}
// Compose automatiquement la meilleure équipe de départ d'une équipe gérée par l'ordinateur.
function autoLU(t) {
  if (S && S.teams && t === S.teams[S.t]) V.sel = null;
  while (sqN(t) < 8)
    t.sq.push({
      n: 'Recruit ' + ((Math.random() * 1e4) | 0),
      p: POS[t.sq.length % 4],
      o: 50,
      e: 100,
      f: 40,
      g: 0,
    });
  const u = new Set(),
    sc = (x) => x.o * (0.7 + (0.3 * x.e) / 100) * (x.inj || x.sus ? 0.05 : 1);
  t.lu = slots(t.form).map((p) => {
    let b = -1,
      bs = -1;
    t.sq.forEach((x, i) => {
      if (!u.has(i) && !x.rv && x.p == p && sc(x) > bs) {
        bs = sc(x);
        b = i;
      }
    });
    // Pas assez de joueurs à ce poste : on prend le meilleur joueur d'un poste voisin (ATT↔MID↔DEF) ;
    // un gardien ne joue jamais en champ, et un joueur de champ ne garde les buts qu'en dernier recours.
    if (b < 0) {
      const PI = { DEF: 0, MID: 1, ATT: 2 },
        adj = (x) => (x.p == p ? 1 : x.p == 'GK' || p == 'GK' ? 0.05 : Math.abs(PI[x.p] - PI[p]) == 1 ? 0.85 : 0.7);
      bs = -1;
      t.sq.forEach((x, i) => {
        if (!u.has(i) && !x.rv && sc(x) * adj(x) > bs) {
          bs = sc(x) * adj(x);
          b = i;
        }
      });
    }
    if (b < 0)
      t.sq.forEach((x, i) => {
        if (b < 0 && !u.has(i)) b = i;
      });
    u.add(b);
    return b;
  });
}
// Pied fort des joueurs, zones de jeu (carte de chaleur) et leur effet sur la note.
const foot = (p) => {
    if (!p.ft) {
      let h = 0;
      for (const c of p.n) h = (h * 29 + c.charCodeAt(0)) % 9967;
      const r = h % 100;
      p.ft = r < 10 ? 'B' : r < 34 ? 'L' : 'R';
    }
    return p.ft;
  },
  FTN = { L: 'Left foot', R: 'Right foot', B: 'Two-footed' },
  footIc = (p) => {
    const f = foot(p);
    return f == 'B'
      ? '<svg class="ic" aria-hidden="true"><use href="#i-footl"/></svg><svg class="ic" aria-hidden="true" style="margin-left:-.5em"><use href="#i-footr"/></svg>'
      : '<svg class="ic" aria-hidden="true"><use href="#i-foot' + f.toLowerCase() + '"/></svg>';
  },
  footF = (x, pos, t, k) => {
    if (k == null || pos == 'GK') return 1;
    const f = foot(x);
    if (f == 'B') return 1;
    const y = pos_(t, k)[1],
      sd = y < 0.38 ? 'L' : y > 0.62 ? 'R' : '';
    if (!sd) return 1;
    return f == sd ? 1.01 : 0.96;
  },
  pos_ = (t, k) => {
    try {
      return pos(t, k, 0);
    } catch (e) {
      return [0.5, 0.5];
    }
  },
  HMC = 8,
  HMR = 5,
  hmCalc = (p, x0, y0) => {
    const sp = { GK: [0.07, 0.14], DEF: [0.12, 0.17], MID: [0.16, 0.2], ATT: [0.13, 0.17] }[p.p] || [
        0.15, 0.2,
      ],
      f = foot(p),
      y1 = y0 + (f == 'L' ? -0.04 : f == 'R' ? 0.04 : 0),
      x1 = x0 + (p.p == 'ATT' ? 0.07 : 0),
      g = [];
    for (let r = 0; r < HMR; r++)
      for (let c = 0; c < HMC; c++) {
        const cx = (c + 0.5) / HMC,
          cy = (r + 0.5) / HMR;
        g.push(Math.exp(-(Math.pow((cx - x1) / sp[0], 2) + Math.pow((cy - y1) / sp[1], 2)) / 2));
      }
    return g;
  },
  hmAdd = (p, t, k) => {
    if (!p) return;
    const q = pos_(t, k),
      g = hmCalc(p, q[0], q[1]);
    p.hm = p.hm || Array(HMC * HMR).fill(0);
    g.forEach((v, i) => (p.hm[i] += Math.round(v * 100)));
    p.hmn = (p.hmn || 0) + 1;
    if (p.hmn > 60) {
      p.hm = p.hm.map((v) => Math.round(v / 2));
      p.hmn = 30;
    }
  },
  hmSvg = (p) => {
    const real = p.hm && (p.hmn || 0) > 0,
      x0 = [0.05, 0.24, 0.46, 0.68][Math.max(0, POS.indexOf(p.p))],
      g = real ? p.hm : hmCalc(p, x0, 0.5),
      mx = Math.max(1, ...g),
      col = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' }[p.p] || '#888';
    let c = '';
    g.forEach((v, i) => {
      const r = Math.floor(i / HMC),
        cc = i % HMC;
      c += `<rect x="${cc * 20}" y="${r * 20}" width="20" height="20" fill="${col}" opacity="${(0.06 + 0.9 * Math.pow(v / mx, 1.2)).toFixed(2)}"/>`;
    });
    return `<svg viewBox="0 0 160 100" class="hmv" role="img" aria-label="Playing zones"><rect width="160" height="100" fill="#14301f"/>${c}<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"><rect x=".5" y=".5" width="159" height="99"/><path d="M80 0v100"/><circle cx="80" cy="50" r="12"/><rect x=".5" y="27" width="22" height="46"/><rect x="137.500" y="27" width="22" height="46"/></g></svg><div class="mu" style="font-size:11px;display:flex;justify-content:space-between"><span>Defence</span><span>${real ? 'Out of ' + p.hmn + ' match' + (p.hmn > 1 ? 's' : '') : 'Projection (position)'}</span><span>Attack ›</span></div>`;
  };
// NOTE EFFICACE d'un joueur à un poste : note × (bonus de poste, pied fort, fatigue, moral…).
// C'est le cœur du calcul de la force d'équipe.
const eff = (t, i, pos, k) => {
  const x = t.sq[i];
  return (
    x.o *
    (x.p == pos ? (x.rc ? 0.95 : 1) : x.rc && x.rc.to == pos ? 0.75 + 0.25 * (1 - Math.max(0, x.rc.left) / x.rc.tot) : 0.75) *
    footF(x, pos, t, k) *
    (0.7 + (0.3 * x.e) / 100) *
    (x.inj || x.sus ? 0.3 : 1) *
    (x.or == 1 ? 0.95 : 1) *
    (fluK(x) == 'none' ? 1.03 : 1) * // compensation : les Pirates, sans Fluide, jouent avec plus de rage

    (x.or == 2 && pos != 'ATT' ? 1.05 : 1) *
    (0.92 + 0.16 * ((x.mo ?? 60) / 100)) *
    (x.nz ? 1 - x.nz.s * 0.25 * (x.nz.l / x.nz.t) : 1) *
    capF(t, x)
  );
};
// Force d'une équipe par ligne (gardien, défense, milieu, attaque) à partir de ses titulaires.
function str(t) {
  const r = str0(t),
    m = tacMods(t);
  const x = atFx(t);
  r.d += m.d + x.d;
  r.mid += m.m + x.m;
  r.a += m.a + x.a;
  r.c = m.c + x.c;
  r.det = x.det;
  r.g = m.g;
  r.wt = m.wt;
  return r;
}
// Force de base d'une équipe (sans les bonus tactiques, ajoutés par str ci-dessus).
function str0(t) {
  const s = slots(t.form),
    L = { GK: [], DEF: [], MID: [], ATT: [] };
  t.lu.forEach((i, k) => L[s[k]].push(eff(t, i, s[k], k)));
  const av = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 15), // ligne vide : très faible, jamais nulle
   
    m = t.m - 1;
  return {
    gk: av(L.GK) + (t == me() ? skL('t3') : 0),
    d:
      av(L.DEF) * 0.7 +
      av(L.GK) * 0.3 -
      m * 3 +
      (t == me() ? stL('a') + skL('t1') + mgb('an') : 0) -
      ((t.ln?.d ?? 1) - 1) * 2,
    mid:
      av(L.MID) +
      (t == me() ? skL('t2') : 0) +
      ((t.pr ?? 1) - 1) * 2.5 +
      ((t.ln?.d ?? 1) - 1) * 1.5 +
      [2, 0, -1.5][t.ln?.m ?? 1],
    a:
      av(L.ATT) * 0.6 +
      av(L.MID) * 0.4 +
      m * 3 +
      (t == me() ? stL('a') + skL('t1') + mgb('an') : 0) +
      [-1, 0, 2][t.ln?.m ?? 1],
    f: av(t.lu.map((i) => (fluK(t.sq[i]) == 'none' ? 0 : t.sq[i].f) * (t.sq[i].nz ? 1 - t.sq[i].nz.s * 0.5 : 1))),
  };
}
// Crée l'objet « match » : les deux équipes, score 0-0, minute 0, journal, état des cartons…
const mk = (h, a) => ({
  t: [S.teams[h], S.teams[a]],
  h,
  a,
  sc: [0, 0],
  min: 0,
  lg: [],
  dby: rivK(S.teams[h].name, S.teams[a].name),
  st: { poss: [0, 0], pas: [0, 0], tir: [0, 0], cad: [0, 0], fau: [0, 0] },
});
// MOTEUR DE MATCH : simule une tranche de 3 minutes (occasions, tirs, buts, cartons, blessures,
// pouvoirs spéciaux).
// État des effets de fluide en cours dans le match (paralysie, glu, agilité, bulle, bouclier, confusion).
const fzS = (M) => (M.fz2 = M.fz2 || { frz: [-1, -1], stk: [-1, -1], agl: [-1, -1], bub: [-1, -1], shd: [0, 0], cf: null });
// Effets durables des fluides, appliqués à la force des équipes à chaque tour.
function fxTick(M, sh) {
  const z = fzS(M),
    m = M.min;
  [0, 1].forEach((i) => {
    if (z.frz[i] >= m) {
      sh[i].d *= 0.55;
      sh[i].mid *= 0.75;
    }
    if (z.stk[i] >= m) {
      sh[i].mid *= 0.8;
      sh[i].a *= 0.75;
    }
  });
  if (z.cf && z.cf.until >= m && !z.cf.gk) sh[z.cf.t].d *= 0.88;
}
// Déclenchement d'un fluide d'attaque : effet propre à chaque fluide.
function fxOn(M, at, fx) {
  const z = fzS(M),
    D = 1 - at,
    m = M.min,
    T = M.t[at],
    O = M.t[D];
  if (fx.k == 'metalcry') {
    z.frz[D] = m + 6;
    M.lg.push(`${m}’ ⚡ Metal Scream: the defence of ${O.name} is paralysed`);
  } else if (fx.k == 'furnace') {
    z.stk[D] = m + 6;
    M.lg.push(`${m}’ 🔥 A sticky substance glues the players of ${O.name}`);
  } else if (fx.k == 'agile') {
    z.agl[at] = m + 6;
    M.lg.push(`${m}’ 🦁 The Spirit of Ibo makes ${T.name} elusive`);
  } else if (fx.k == 'bubble') {
    z.bub[at] = m + 6;
    M.lg.push(`${m}’ 🫧 The ball is trapped in a bubble: ${T.name} keeps it`);
  } else if (fx.k == 'confuse') {
    const sl = slots(O.form),
      c = O.lu.map((li, k) => [k, O.sq[li]]).filter(([k]) => (sl[k] == 'DEF' || sl[k] == 'GK') && !(M.rd && M.rd[D + '_' + k] > M.min));
    if (c.length) {
      c.sort((x, y) => y[1].o - x[1].o);
      const [k, p] = c[0];
      z.cf = { t: D, until: m + 9, gk: sl[k] == 'GK', nm: p.n };
      M.lg.push(`${m}’ 😵 The brainwave sows confusion in ${p.n} (${O.name})`);
    }
  } else if (fx.k == 'smog') {
    let n = 0;
    T.lu.forEach((li) => {
      const p = T.sq[li];
      if (planet(p.og || '') != 'Ombra') {
        p.e = Math.max(30, p.e - 4);
        n++;
      }
    });
    if (n) M.lg.push(`${m}’ ☠️ The Smog wears down the players who aren't Shadows`);
  } else if (fx.k == 'multi' && Math.random() < 0.06) {
    const q = T.lu.filter((li) => T.sq[li].p != 'GK').sort(() => Math.random() - 0.5).slice(0, 2);
    q.forEach((li) => (T.sq[li].e = Math.max(30, T.sq[li].e - 15)));
    M.lg.push(`${m}’ ⚠️ Dangerous Multiflux resonance: ${q.map((li) => T.sq[li].n).join(' and ')} are exhausted`);
  }
}
function tick(M) {
  M.sx = null;
  const sh = M.t.map(str);
  if (typeof vesMul == 'function') vesMul(M, sh);
  capTick(M, sh);
  (M.hm || []).forEach((u, i) => {
    if (u && M.min <= u) {
      sh[i].mid *= 1.06;
      sh[i].a *= 1.06;
      sh[i].d *= 1.06;
    }
  });
  shoutFx(M, sh);
  advTick(M);
  fxTick(M, sh);
  [0, 1].forEach((i) => {
    const n = Object.keys(M.rd || {}).filter((kk) => kk[0] == i && M.rd[kk] > M.min).length;
    Object.keys(M.rd || {}).forEach((kk) => {
      if (kk[0] == i && M.rd[kk] <= M.min && !(M.rb = M.rb || {})[kk]) {
        M.rb[kk] = 1;
        M.lg.push(`${M.min}’ ↩ ${M.t[i].sq[M.t[i].lu[+kk.slice(2)]].n} comes back onto the pitch (${M.t[i].name})`);
      }
    });
    if (n) {
      const f = 1 - 0.12 * n;
      sh[i].mid *= f;
      sh[i].a *= f;
      sh[i].d *= f;
    }
  });
  if (M.min > 60)
    sh.forEach((q, i) => {
      const df = M.sc[i] - M.sc[1 - i];
      if (df < 0) q.a += 0.8 * atCl(q.det || 0, 3);
      else if (df > 0) q.d += 0.8 * atCl(q.det || 0, 3);
    });
  // Avantage du terrain : +8 % au milieu pour l'équipe qui reçoit ; aucun en Galactik Cup (Genèse Stadium, terrain neutre).
  const hf = S.ctx == 'C' ? 1 : 1.08,
    ph = (sh[0].mid * hf) / (sh[0].mid * hf + sh[1].mid);
  let at = Math.random() < ph ? 0 : 1;
  [0, 1].forEach((i) => {
    if (fzS(M).bub[i] >= M.min) at = i;
  });
  const dx = fxOf(M.t[1 - at].name);
  if ((dx.t == 'd' || dx.k == 'furnace') && fz(M, 1 - at, sh[1 - at].f)) {
    M.lg.push(`${M.min}’ 🌀 ${dx.n} (${M.t[1 - at].name})`);
    if (dx.k == 'furnace') {
      M.lg.push(`${M.min}’ 🔥 The sticky substance of ${M.t[1 - at].name} stops the attack`);
      M.sx = { k: 'build', at, bn: 'FOURNAISE', sub: M.t[1 - at].name, bc: FXV.furnace };
      return;
    }
    if (dx.k == 'weight') {
      M.sx = { k: 'build', at };
      return;
    }
    if (dx.k == 'block') {
      M.sx = { k: 'block', at, fn: dx.n };
      return;
    }
    at = 1 - at;
  }
  const a = sh[at],
    d = sh[1 - at],
    t = M.t[at],
    fx = fxOf(t.name),
    fl = fx.t == 'a' && fz(M, at, a.f),
    pb = Math.max(0.45, Math.min(0.85, 0.62 + (a.mid - d.mid) / 200)),
    au = (M.au = M.au || [-1, -1]);
  if (fl) fxOn(M, at, fx);
  if (fl && fx.k == 'aura') {
    au[at] = M.min + 8;
    M.lg.push(`${M.min}’ 🌀 ${fx.n} (${t.name}): passes become almost perfect`);
  }
  const pc = M.min <= au[at] ? Math.max(pb, 0.9) : pb,
    pa = (M.st.pa = M.st.pa || [
      [0, 0],
      [0, 0],
    ]);
  pa[at][0] += pc;
  pa[at][1]++;
  M.bx = at ? 0.5 - 0.2 * Math.random() : 0.5 + 0.2 * Math.random();
  M.by = 0.25 + Math.random() * 0.5;
  anaTick(M, at, false);
  M.st.poss[at]++;
  M.st.pas[at] += 3 + Math.round(a.mid / 12 + Math.random() * 3);
  if (Math.random() < (M.dby == 'C' ? 0.4 : M.dby ? 0.35 : 0.2)) {
    M.st.fau[1 - at]++;
    if (foulEv(M, at)) return;
  }
  if (
    !(fl && Math.random() < (FXB[fx.k] || 0)) &&
    Math.random() >
      Math.min(0.58, 0.27 * Math.pow(a.a / d.d, 1.5)) *
        (pc / pb) *
        (1 + (a.c || 0)) *
        (M.ev && M.ev.k == 'met' ? 0.5 : 1) *
        [1.2, 1, 0.85][t.ln?.a ?? 1] *
        (M.dby == 'C' ? 1.2 : M.dby ? 1.15 : 1) *
        (fl && fx.k == 'boots' ? 1.2 : 1) *
        (fzS(M).agl[at] >= M.min ? 1.3 : 1)
  ) {
    M.sx = { k: 'build', at };
    return;
  }
  const s = slots(t.form),
    w = t.lu.map(
      (li, k) =>
        (s[k] == 'ATT' ? 3 : s[k] == 'MID' ? 1 : s[k] == 'DEF' ? 0.15 : 0) * [1, 2, 0.3][t.sq[li].or ?? 0] * (a.wt ? a.wt[k] : 1),
    );
  let r = Math.random() * w.reduce((x, y) => x + y),
    k = 0;
  while ((r -= w[k]) > 0) k++;
  const pl = t.sq[t.lu[k]],
    u = Math.random(),
    m = M.min,
    kk = fl ? fx.k : '';
  let gk = d.gk,
    b = 0;
  const gp = M.t[1 - at].sq[M.t[1 - at].lu[0]],
    dp = atDev(pl);
  if (gp) gk *= 1 + 0.012 * atCl(atDev(gp)[1], 4);
  // FLUIDE DU GARDIEN : un gardien doté de Fluide peut l'utiliser pour stopper une frappe (+25 % à son niveau).
  // La fréquence dépend de l'usage du Fluide de son équipe, de son taux de Fluide et du score en fin de match.
  let gfl = false;
  if (gp && fluK(gp) != 'none' && (gp.f || 0) > 0 && !((M.rd || {})[1 - at + '_0'] > M.min)) {
    const tg = M.t[1 - at],
      pgf = Math.max(
        0.1,
        Math.min(0.55, [0.16, 0.28, 0.4][tg.fo ?? 1] + ((gp.f || 0) - 60) / 600 + (M.sc[1 - at] < M.sc[at] && M.min >= 60 ? 0.08 : 0)),
      );
    if (Math.random() < pgf) {
      gfl = true;
      gk *= 1.25;
      (M.fu = M.fu || [0, 0])[1 - at]++;
      gp.e = Math.max(40, gp.e - [0.15, 0.3, 0.6][tg.fo ?? 1]);
    }
  }
  if (kk == 'smog') b = 0.12;
  if (kk == 'ionic') b = 0.08;
  if (kk == 'metalcry') {
    gk *= 0.8;
    b = 0.08;
  }
  if (kk == 'confuse') b = 0.06;
  if (fzS(M).cf && fzS(M).cf.gk && fzS(M).cf.t == 1 - at && fzS(M).cf.until >= m) gk *= 0.85;
  if (kk == 'agile') b = 0.06;
  if (kk == 'bubble') b = 0.05;
  if (kk == 'breath' || kk == 'multi') {
    b = 0.22;
    t.lu.forEach((j) => (t.sq[j].e = Math.min(100, t.sq[j].e + 2)));
  }
  if (kk == 'stun') {
    gk *= 0.7;
    b = 0.1;
  }
  if (kk == 'comeback') b = M.sc[at] < M.sc[1 - at] ? 0.4 : 0.15;
  if (kk == 'chance') b = 0.1;
  if (kk == 'surge') b = 0.05 + 0.4 * Math.min(1, m / 90);
  if (kk == 'mirage') b = 0.06;
  if (kk == 'furnace') b = 0.12 + (m > 60 ? 0.1 : 0);
  if (kk == 'boots') b = 0.14;
  if (kk == 'wild') b = Math.random() < 0.5 ? 0.45 : -0.1;
  if (kk == 'eye') b = 0.1 + (pl.o - 60) / 120;
  if (kk == 'sync') b = Math.max(0, Math.min(0.35, (a.mid - d.mid) / 60 + 0.1));
  if (kk == 'late') b = m > 70 ? 0.5 : 0.05;
  M.bx = at ? 0.1 : 0.9;
  M.st.tir[at]++;
  if (M.mm && M.mm.length) M.mm[M.mm.length - 1][1] = 1.5;
  let pg = Math.min(0.75, Math.max(0.06, 0.32 * Math.pow(pl.o / gk, 1.4))) + b;
  pg *= [0.85, 1, 1.2][t.ln?.a ?? 1] * 0.88; // plus de tirs, mais un peu moins de réussite : le nombre de buts reste raisonnable
  pg += (a.g || 0) + (a.pgb || 0) + 0.007 * atCl(dp[1], 4) + (m > 70 ? 0.004 * atCl(dp[7], 4) : 0);
  if (kk == 'double') pg = 1 - (1 - pg) * (1 - pg);
  if (kk == 'calc') pg = 0.45;
  if (fl) M.lg.push(`${m}’ ✨ ${fx.n} !`);
  let goal = u < pg;
  const Dd = 1 - at,
    dfx = fxOf(M.t[Dd].name),
    zs = fzS(M);
  // Bouclier du Souffle : une fois par match, repousse un but encaissé.
  if (goal && (dfx.k == 'breath' || dfx.k == 'multi') && !zs.shd[Dd] && Math.random() < 0.6) {
    zs.shd[Dd] = 1;
    goal = false;
    (M.fu = M.fu || [0, 0])[Dd]++;
    M.lg.push(`${m}’ 🛡️ Breath shield (${M.t[Dd].name}): the goal is pushed back`);
  }
  M.sx = {
    k: 'shot',
    at,
    pl: k,
    fl: !!fl,
    fn: fl ? fx.n : '',
    fxk: fl ? fx.k : '',
    gf: gfl ? 1 : 0,
    gn: gfl ? gp.n : '',
    o: goal ? 'goal' : u < pg + 0.3 || u < pg ? 'save' : 'miss',
  };
  if (u < pg + 0.3) M.st.cad[at]++;
  stEv(M, goal ? 'g' : u < pg + 0.3 ? 's' : 'w', at, pl, 1);
  if (goal) {
    M.bx = at ? 0.01 : 0.99;
    M.sc[at]++;
    if (!M.cup && !M.ab) pl.g++;
    M.lg.push(`${m}’ ⚽ <b>GOAL! ${pl.n}</b> (${t.name}) ${M.sc[0]}-${M.sc[1]}`);
    if (fx.k == 'harmony') {
      (M.hm = M.hm || [0, 0])[at] = m + 12;
      M.lg.push(`${m}’ 🎶 ${fx.n} (${t.name}): the whole choir rises a tone`);
    }
  } else if (gfl && u < pg + 0.3) M.lg.push(`${m}’ 🧤✨ ${gp.n} uses the Flux: save from ${pl.n} !`);
  else M.lg.push(u < pg + 0.3 ? `${m}’ 🧤 Goalkeeper saves from ${pl.n}` : `${m}’ ${pl.n} shoots wide`);
  if (gfl && goal) M.lg.push(`${m}’ 🧤 ${gp.n} used the Flux, but can do nothing`);
}
// Note chaque tir au moment où il a lieu (but, arrêt, à côté), avec le tireur et le gardien en face :
// les statistiques d'après-match se calculent sur cette liste, dans toutes les langues.
function stEv(M, k, at, p, op) {
  const D = M.t && M.t[1 - at],
    gi = D && D.lu ? D.lu.find((i) => D.sq[i] && D.sq[i].p == 'GK') : null;
  (M.se = M.se || []).push({ k, s: at, p, g: gi != null ? D.sq[gi] : null, op });
}
// Gère une faute : exclusion de 5 minutes, coup franc, penalty (pas de cartons dans Galactik Football).
function foulEv(M, at) {
  const D = 1 - at,
    T = M.t[D],
    A = M.t[at],
    sl = slots(T.form),
    out = (M.rd = M.rd || {}),
    m = M.min,
    isOut = (d, k) => (M.rd[d + '_' + k] || 0) > m,
    nOut = T.lu.filter((x, k) => isOut(D, k)).length;
  let w = T.lu.map((li, k) => (k == 0 || isOut(D, k) ? 0 : sl[k] == 'ATT' ? 1 : 2)),
    r = Math.random() * w.reduce((x, y) => x + y, 0),
    k = 0;
  while (k < w.length - 1 && (r -= w[k]) > 0) k++;
  const p = T.sq[T.lu[k]];
  if (!p) return false;
  const key = D + '_' + k,
    u = Math.random(),
    pm = (M.dby == 'C' ? 1.4 : M.dby ? 1.3 : 1) * (1 + (T.pr ?? 1) * 0.12) * foulMul(M, D, T);
  let card = null;
  if (u < 0.14 * pm && nOut < 2) card = 'x';
  M.lg.push(`${m}’ Foul by ${p.n} (${T.name})`);
  if (card) {
    // Exclusion : le joueur quitte le terrain 5 minutes puis revient.
    out[key] = m + 5;
    stP(p).ex = (stP(p).ex || 0) + 1;
    M.lg.push(
      `${m}’ <b style="color:#ff8a3b">5-minute sin bin</b> for ${p.n} : ${T.name} plays at ${6 - nOut}, back to ${m + 5} minute`,
    );
  }
  if (Math.random() < 0.045) {
    const sa = slots(A.form),
      wa = A.lu.map((li, j) =>
        (M.rd && M.rd[at + '_' + j] > M.min) ? 0 : (sa[j] == 'ATT' ? 3 : sa[j] == 'MID' ? 1.5 : 0.2) * A.sq[li].o,
      );
    let r2 = Math.random() * wa.reduce((x, y) => x + y, 0),
      j = 0;
    while (j < wa.length - 1 && (r2 -= wa[j]) > 0) j++;
    const pl = A.sq[A.lu[j]],
      gk = str(T).gk,
      pg = Math.min(0.88, Math.max(0.5, 0.74 * Math.pow(pl.o / gk, 0.35))),
      u2 = Math.random();
    M.lg.push(`${m}’ Penalty for ${A.name} !`);
    M.st.tir[at]++;
    let o = 'miss';
    if (u2 < pg) {
      o = 'goal';
      M.sc[at]++;
      if (!M.cup && !M.ab) pl.g++;
      M.st.cad[at]++;
      M.lg.push(`${m}’ ⚽ <b>GOAL from a penalty! ${pl.n}</b> (${A.name}) ${M.sc[0]}-${M.sc[1]}`);
    } else if (u2 < pg + (1 - pg) * 0.6) {
      o = 'save';
      M.st.cad[at]++;
      M.lg.push(`${m}’ 🧤 Penalty saved by the goalkeeper from ${pl.n}`);
    } else M.lg.push(`${m}’ ${pl.n} misses his penalty`);
    stEv(M, o == 'goal' ? 'g' : o == 'save' ? 's' : 'w', at, pl, 0);
    M.sx = { k: 'shot', at, pl: j, fl: false, fn: '', o, pen: 1 };
    return true;
  }
  if (Math.random() < 0.22) {
    const sa = slots(A.form),
      wa = A.lu.map((li, j) =>
        (M.rd && M.rd[at + '_' + j] > M.min) ? 0 : (sa[j] == 'ATT' ? 2 : sa[j] == 'MID' ? 2 : 0.2) * A.sq[li].o,
      );
    let r2 = Math.random() * wa.reduce((x, y) => x + y, 0),
      j = 0;
    while (j < wa.length - 1 && (r2 -= wa[j]) > 0) j++;
    const pl = A.sq[A.lu[j]],
      gk = str(T).gk,
      pg = Math.min(0.2, Math.max(0.04, 0.09 * Math.pow(pl.o / gk, 1.5))),
      u2 = Math.random();
    M.lg.push(`${m}’ Dangerous free kick for ${A.name}, taken by ${pl.n}`);
    M.st.tir[at]++;
    let o = 'miss';
    if (u2 < pg) {
      o = 'goal';
      M.sc[at]++;
      if (!M.cup && !M.ab) pl.g++;
      M.st.cad[at]++;
      M.lg.push(`${m}’ ⚽ <b>GOAL from a free kick! ${pl.n}</b> (${A.name}) ${M.sc[0]}-${M.sc[1]}`);
    } else if (u2 < pg + 0.45) {
      o = 'save';
      M.st.cad[at]++;
      M.lg.push(`${m}’ 🧤 The goalkeeper pushes away the free kick from ${pl.n}`);
    } else M.lg.push(`${m}’ The free kick from ${pl.n} goes wide`);
    stEv(M, o == 'goal' ? 'g' : o == 'save' ? 's' : 'w', at, pl, 0);
    M.sx = { k: 'shot', at, pl: j, fl: false, fn: '', o, fk: 1 };
    return true;
  }
  if (card) {
    M.sx = {
      k: 'foul',
      at,
      bn: 'EXCLUSION 5 MIN',
      sub: p.n + ' (' + T.name + ')',
      bc: '#ff8a3b',
      card,
      tm: D,
      kk: k,
    };
    return true;
  }
  return false;
}
// FIN DE MATCH : points, buts, argent gagné (billetterie, primes…), fatigue, blessures et
// statistiques.
function fin(M) {
  if (M.ab) M.sc = [0, 0];
  const [x, y] = M.sc;
  [
    [0, 1],
    [1, 0],
  ].forEach(([i, j]) => {
    const t = M.t[i],
      g = M.sc[i],
      c = M.sc[j];
    t.pl++;
    capFin(t, g, c);
    try {
      t.lu.forEach((li, k) => hmAdd(t.sq[li], t, k));
    } catch (e) {}
    t.sq.forEach((p) => {
      if (p.sus > 0) p.sus--;
      if (p.ns) {
        p.sus = p.ns;
        if (t == me())
          mail(
            'Suspension: ' + p.n,
            p.n +
              ' is suspended for ' +
              p.ns +
              ' match' +
              (p.ns > 1 ? 's' : '') +
              ' following his cards.',
          );
        p.ns = 0;
      }
    });
    if (t == me()) {
      try {
        rwMatch(g, c, M.t[j].name);
        tcgAward(g, c);
        tcgEvents(g, c, M.t[j].name);
        if (S.coaches && S.coaches.length) tx('Coaches\' wages', -12 * S.coaches.length);
      } catch (e) {}
      // Revenus de match : plus la division est haute, plus ils sont élevés (droits TV, public, sponsors…).
      const dm = S.ctx == 'C' ? 1 : DVM[dvOf(t)];
      tx('TV rights', Math.round(80 * dm));
      // Pas de billetterie en Galactik Cup : le Genèse Stadium n'appartient à aucune équipe.
      tx('Ticketing', i == 0 && S.ctx != 'C' ? Math.round(gate() * (M.dby == 'C' ? 1.4 : M.dby ? 1.2 : 1)) : 0);
      tx('Win bonuses', g > c ? Math.round(150 * dm) : 0);
      tx('Sponsors', Math.round(spons() * dm));
      tx('Shop', Math.round(shop() * dm));
      tx('Wages', t.nat ? 0 : -t.sq.reduce((s, p) => s + sal(p), 0));
    }
    t.gf += g;
    t.ga += c;
    if (g > c) {
      t.w++;
      t.pts += 3;
    } else if (g == c) {
      t.d++;
      t.pts++;
    } else t.l++;
    // Forme récente (5 derniers matchs) pour la page Championnat : V = victoire, N = nul, D = défaite.
    if (S.ctx != 'C') (t.fm = t.fm || []).push(g > c ? 'V' : g == c ? 'N' : 'D'), t.fm.length > 5 && t.fm.shift();
    // Risque de blessure par titulaire et par match (réglage : plus la valeur est basse, moins il y a de blessés).
    t.lu.forEach((k) => {
      const p = t.sq[k];
      if (!p.inj && Math.random() < (t == me() ? Math.max(0.003, 0.016 - 0.002 * stL('k')) : 0.011) * (1 - 0.05 * atCl(atDev(p)[6], 4)) * (p.nz ? 2.2 : 1)) {
        p.inj = 2 + ((Math.random() * 4) | 0);
        if (t == me())
          mail(
            'Injury: ' + p.n,
            p.n + ' is injured for ' + p.inj + ' matchdays. A better physio reduces the risk.',
          );
      }
    });
    t.sq.forEach((p, k) => {
      if (p.nz) {
        p.nz.l -= t.lu.includes(k) ? 1.6 : 0.5; // jouer avec la nausée accélère l’adaptation (mais double presque le risque de blessure)
        if (p.nz.l <= 0) {
          p.cp = p.cp || {};
          p.cp[t.name] = 95;
          p.nz = null;
          if (t == me())
            mail('Flux mastered: ' + p.n, p.n + ' has taken on the Flux of ' + t.name + '.');
        }
      }
      if (t.lu.includes(k)) p.mp = (p.mp || 0) + 1;
      p.e = t.lu.includes(k)
        ? Math.max(45, p.e - (19.2 - attrs(p)[8] * 0.4) - ((t.pr ?? 1) == 2 ? 4 : 0) - tacMods(t).f * 1.5)
        : Math.min(100, p.e + 18 + (t == me() ? stL('k') * 3 : 0));
    });
  });
  S.res.push([M.h, M.a, x, y]);
  (S.hist[S.md] = S.hist[S.md] || []).push([M.h, M.a, x, y]);
  stPost(M);
  // Compte rendu du match par mail (js/cr.js).
  if (typeof crMail == 'function') crMail(M);
}
// Renvoie l'équipe du joueur.
const me = () => S.teams[S.t];
// Lance la journée de match avec un écran de chargement.
function startMD() {
  ensureCtx();
  load('Preparing the match…', startMD0);
}
// Lance la journée : simule d'abord tous les AUTRES matchs de la journée (et enregistre leurs
// résultats dans S.lr), puis prépare le match du joueur.
function startMD0() {
  if (S.md >= S.fx.length) return;
  // Les autres matchs de la journée ne sont simulés qu'une seule fois, même si on relance la journée (match interrompu, rechargement…).
  const sk = S.season + ':' + S.ctx + ':' + S.md,
    again = S.simd == sk;
  if (!again) {
  // Ligue : rappel des conditions de licence à la mi-saison.
  if (S.ctx != 'C' && S.md == Math.floor(S.fx.length / 2) && S.lmm != S.season) {
    S.lmm = S.season;
    lgMidMail();
  }
  S.res = [];
  S.teams.concat(S.ctx == 'C' && S.mode == 'C' && S.alt ? S.alt.teams : []).forEach((t) =>
    t.sq.forEach((p) => {
      if (p.inj && (S.ctx != 'C' || S.mode == 'C')) {
        p.inj--;
        if (p.inj > 1 && mgb('med') && me().sq.includes(p) && Math.random() < 0.35) p.inj--;
      }
    }),
  );
  if (S.ctx != 'C') loans();
  if (S.ctx == 'C') natPrep();
  fixLU(me());
  if (S.ctx != 'C') aiMarket();
  // Renouvellement du marché et offres de sponsors : planifiés dans l'agenda, sur des jours sans match (agPlan).
  }
  S.teams.forEach((t, i) => {
    if (i != S.t) autoLU(t);
  });
  let um = null;
  S.fx[S.md].forEach(([h, a]) => {
    if (h == S.t || a == S.t) um = [h, a];
    else if (!again) {
      const M = mk(h, a);
      evRoll(M);
      for (let i = 1; i <= 30 && !M.ab; i++) {
        M.min = i * 3;
        tick(M);
        if (M.pol && M.min >= M.pol) M.ab = 1;
      }
      fin(M);
      if (!S.lr || S.lr.md != S.md || S.lr.sn != S.season) S.lr = { md: S.md, sn: S.season, r: [] };
      S.lr.r.push([
        M.t[0].em,
        M.t[0].name,
        M.sc[0],
        M.sc[1],
        M.t[1].name,
        M.t[1].em,
        M.t[0].pts + M.t[1].pts + 2 * (M.sc[0] + M.sc[1]) + (Math.abs(M.sc[0] - M.sc[1]) >= 3 ? 4 : 0),
      ]);
    }
  });
  S.simd = sk;
  if (um) {
    V.m = mk(...um);
    V.lnx = 0;
    V.mxp = null;
    V.mxd = 0;
    evRoll(V.m);
    if (typeof vesTry == 'function') vesTry(V.m);
    if (typeof tifoTry == 'function') tifoTry(V.m);
    V.sub = 3;
    V.tab = 'match';
  } else {
    S.md++;
    mail(
      'Event: rest day',
      'Your team has a bye this matchday (odd number of teams). Make the most of it to recover.',
    );
    if (S.md >= S.fx.length) seasonEnd();
  }
  save();
  render();
}
// Fait avancer le match automatiquement selon la vitesse choisie.
function loop() {
  stop();
  MAN.unfin();
  if (MAN.on())
    V.iv = setInterval(() => {
      if (MAN.idle()) step();
    }, 120);
  else V.iv = setInterval(step, [6000, 4500, 2000][V.sp]);
}
// Met le match en pause.
function stop() {
  clearInterval(V.iv);
  V.iv = null;
}
// Photographie des réglages tactiques au coup d'envoi, pour les remettre tels quels à la fin du match.
function tacSnap(M) {
  const t = me();
  if (M.snap || !M.t.includes(t)) return;
  M.snap = {
    m: t.m,
    pr: t.pr,
    sty: t.sty,
    fo: t.fo,
    fs: t.fs,
    form: t.form,
    lu: t.lu.slice(),
    ti: t.ti ? { ...t.ti } : t.ti,
    ln: t.ln ? { ...t.ln } : t.ln,
    rl: t.sq.map((p) => [p.re, p.or, p.dp]),
  };
}
// Fin de match : les réglages tactiques reviennent à leur valeur d'avant le coup d'envoi.
function tacRestore(M) {
  const t = me(),
    z = M.snap;
  if (!z || !M.t.includes(t)) return;
  ['m', 'pr', 'sty', 'fo', 'fs', 'form', 'ti', 'ln'].forEach((k) => {
    if (z[k] === undefined) delete t[k];
    else t[k] = z[k];
  });
  t.sq.forEach((p, i) => {
    const r = z.rl[i] || [];
    ['re', 'or', 'dp'].forEach((k, j) => {
      if (r[j] === undefined) delete p[k];
      else p[k] = r[j];
    });
  });
  t.lu = z.lu.slice();
  // Si un titulaire d'avant-match est blessé ou suspendu, la composition est refaite.
  if (t.lu.some((i) => !t.sq[i] || t.sq[i].inj || t.sq[i].ns || t.sq[i].sus)) autoLU(t);
  M.snap = null;
  delete V.swp;
  delete V.sug;
}
// Fait avancer le match d'un pas (3 minutes) ; gère mi-temps, fin de match et interruptions.
function step() {
  const M = V.m,
    AO = MAN.on();
  if (M.pso && !M.pso.done) {
    stop();
    return render();
  }
  // Phase finale de la Galactik Cup : égalité à 90’ = prolongation avec but en or (2 × 10 min), puis tirs au but.
  const KO = M.cup && S.ctx == 'C';
  const g0 = M.sc[0] + M.sc[1],
    sc0 = M.sc.slice();
  if (M.min == 0) {
    sfx('whistle');
    tacSnap(M);
  }
  // Photo de l'affichage AVANT la tranche : tant que l'animation n'a pas joué la scène, le journal,
  // le score, la minute et les statistiques montrés au joueur restent ceux d'avant.
  const pre = { n: M.lg.length, st: JSON.parse(JSON.stringify(M.st)), min: M.min };
  M.min += M.et ? 2 : 3;
  tick(M);
  let endNow = false,
    lastK = null;
  if (M.et) {
    if (M.sc[0] != M.sc[1]) {
      endNow = true;
      lastK = 6;
      M.gw = M.sc[0] > M.sc[1] ? 0 : 1;
      M.lg.push(`${M.min}’ 🥇 <b>GOLDEN GOAL!</b> ${M.t[M.gw].name} wins the match in extra time`);
    } else if (M.min >= 110) {
      lastK = 5;
      M.lg.push('🎯 Still no goal after extra time: on to the penalty shootout!');
      psoStart(M);
    } else if (M.min == 100) {
      lastK = 4;
      M.lg.push('⏸ Extra-time half-time: 10 more minutes of golden goal');
    }
  } else if (M.min >= 90) {
    if (KO && M.sc[0] == M.sc[1]) {
      M.et = 1;
      lastK = 3;
      M.lg.push('⏱ 90’: level! Extra time of 2 × 10 minutes with golden goal: the first team to score wins.');
    } else endNow = true;
  }
  M.lastK = lastK;
  if (AO) MAN.push(M, M.sx, M.lg.length, sc0, pre);
  else if (M.sc[0] + M.sc[1] > g0) sfx('goal');
  if ((endNow || lastK) && !AO) sfx('whistle');
  if (M.pol && M.min >= M.pol && M.min < 90) {
    stop();
    M.ab = 1;
    M.lg.push('🚨 The police burst onto the pitch: match stopped!');
    fin(M);
    S.md++;
    report(M);
    M.done = 1;
    tacRestore(M);
    mailFlush();
    save();
    if (AO) MAN.fin();
    render();
    return;
  }
  if (M.min == 45 && ST.ht) {
    stop();
    if (!AO) sfx('whistle');
    M.lg.push('⏸ Half-time: adjust your team');
  }
  if (lastK == 3 || lastK == 4 || lastK == 5) stop();
  if (endNow) {
    stop();
    if (M.cup) S.cup.next.push(cupWin(M));
    else {
      fin(M);
      S.md++;
      report(M);
    }
    M.done = 1;
    tacRestore(M);
    mailFlush();
    save();
  }
  if (AO && !V.iv) MAN.fin();
  render();
}
/* ===== Remplacements : glisser-déposer, annuler, note d'équipe, moral ===== */

// ======================================================================
// REMPLACEMENTS PAR GLISSER-DÉPOSER, ANNULER, NOTE D'ÉQUIPE ET MORAL
// ======================================================================
// Indique si un glisser-déposer est en cours (pour ne pas redessiner l'écran pendant le geste).
const DND = { on: 0, sk: 0, t: 0 };
// Formate un nombre avec une décimale et une virgule (ex. 72,5).
const nf1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
// Note générale de l'équipe = moyenne des notes des titulaires.
function teamNote(t, lu) {
  lu = lu || t.lu;
  return lu.reduce((a, i) => a + (t.sq[i] ? t.sq[i].o : 0), 0) / Math.max(1, lu.length);
}
// Vrai si un match est en cours (minute > 0).
function liveNow() {
  return !!(V.m && !V.m.done && V.m.min > 0);
}
// Historique des échanges de joueurs (pour annuler / rétablir).
function swH() {
  const k = S.ctx + ':' + S.t + ':' + S.md + ':' + S.day + ':' + (V.m ? 1 : 0);
  if (V.hk != k) {
    V.hk = k;
    V.h = { u: [], r: [] };
  }
  return V.h;
}
// Affiche le petit message après un échange (« X remplace Y »).
function swMsg(m) {
  V.swm = m;
  clearTimeout(V.swt);
  V.swt = setTimeout(() => {
    V.swm = '';
    const e = document.getElementById('swm');
    if (e) e.remove();
  }, 3800);
}
// ÉCHANGE deux joueurs (titulaire/titulaire ou remplaçant/titulaire) et enregistre l'action pour
// l'annuler.
function doSwap(a, b) {
  const t = me();
  if (!t || a == b || !t.sq[a] || !t.sq[b] || t.sq[a].rv || t.sq[b].rv) return render();
  const ka = t.lu.indexOf(a),
    kb = t.lu.indexOf(b);
  if (ka < 0 && kb < 0) return render();
  const live = liveNow(),
    cons = (ka < 0 || kb < 0) && live;
  if (cons && V.sub <= 0) {
    swMsg('No more substitutions available in this match.');
    V.sel = null;
    return render();
  }
  // Un joueur remplacé pendant le match ne peut plus y revenir.
  if (cons && V.m && !V.m.done) {
    const back = t.sq[ka < 0 ? a : b];
    if (back && (V.m.xo || []).includes(back.n)) {
      swMsg(back.n + ' has already been substituted: he cannot come back in this match.');
      V.sel = null;
      return render();
    }
  }
  const n0 = teamNote(t),
    h = swH();
  // Remplacement en plein match : on garde la composition de départ et le joueur sorti (pour les notes de fin de match).
  if (cons && V.m && !V.m.done) {
    V.m.l0 = V.m.l0 || t.lu.map((i) => t.sq[i].n);
    (V.m.xo = V.m.xo || []).push(t.sq[ka < 0 ? b : a].n);
  }
  h.u.push({ lu: t.lu.slice(), sub: V.sub, cons, live });
  if (h.u.length > 40) h.u.shift();
  h.r.length = 0;
  if (cons) V.sub--;
  if (ka >= 0 && kb >= 0) [t.lu[ka], t.lu[kb]] = [b, a];
  else if (ka >= 0) t.lu[ka] = b;
  else t.lu[kb] = a;
  const inn = ka < 0 ? a : b,
    out = ka < 0 ? b : a;
  V.dn = { d: teamNote(t) - n0, k: V.m ? V.m.min : -1 };
  V.swp = [a, b];
  setTimeout(() => {
    V.swp = null;
  }, 1000);
  swMsg(
    ka >= 0 && kb >= 0
      ? t.sq[a].n + ' and ' + t.sq[b].n + ' swap positions.'
      : t.sq[inn].n + ' replaces ' + t.sq[out].n + '.',
  );
  try {
    const nc = capSync(t);
    if (nc) V.swm += ' ' + nc.n + ' becomes captain.';
  } catch (e) {}
  V.sel = null;
  V.sug = null;
  save();
  render();
}
// Double-clic sur un joueur : le place automatiquement au meilleur poste.
function dblPlace(i) {
  const t = me();
  if (!t.sq[i]) return render();
  const k = t.lu.indexOf(i);
  if (k < 0) doSwap(i, t.lu[bestSlot(t, i)]);
  else {
    const b = bestIn(t, k);
    if (b != null) doSwap(i, b);
    else render();
  }
}
// Clic sur une carte joueur : sélection, échange ou double-clic.
// Touche Échap : désélectionne le joueur choisi.
document.addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && typeof V != 'undefined' && V && V.sel != null && V.tab == 'tac') {
    V.sel = null;
    V.lc = null;
    render();
  }
});
function pick(i) {
  const t = me(),
    now = Date.now();
  if (i != null && V.lc && V.lc[0] == i && now - V.lc[1] < 450) {
    V.lc = null;
    V.sel = null;
    return dblPlace(i);
  }
  V.lc = [i, now];
  if (V.sel != null && !t.sq[V.sel]) V.sel = null;
  if (i == null || !t.sq[i]) return render();
  if (V.rsel != null) {
    if (!t.sq[V.rsel] || !t.sq[V.rsel].rv) V.rsel = null;
    else if (!t.sq[i].rv) return rvSwap(V.rsel, i);
  }
  if (V.sel == null) {
    V.sel = i;
    return render();
  }
  const a = V.sel,
    b = i;
  V.sel = null;
  if (a == b) return render();
  doSwap(a, b);
}
// Vrai si on peut annuler le dernier échange.
function canUndo() {
  const h = swH(),
    u = h.u[h.u.length - 1];
  return !!u && !u.cons && u.live == liveNow();
}
// Vrai si on peut rétablir un échange annulé.
function canRedo() {
  const h = swH(),
    r = h.r[h.r.length - 1];
  return !!r && r.live == liveNow();
}
// Annule le dernier échange de joueurs.
function undoSw() {
  if (!canUndo()) return render();
  const t = me(),
    h = swH(),
    u = h.u.pop();
  if (!u.lu.every((i) => t.sq[i])) {
    h.u.length = 0;
    return render();
  }
  h.r.push({ lu: t.lu.slice(), live: u.live });
  t.lu.splice(0, t.lu.length, ...u.lu);
  V.dn = null;
  V.sel = null;
  swMsg('Change undone.');
  save();
  render();
}
// Rétablit un échange annulé.
function redoSw() {
  if (!canRedo()) return render();
  const t = me(),
    h = swH(),
    r = h.r.pop();
  h.u.push({ lu: t.lu.slice(), sub: V.sub, cons: false, live: r.live });
  t.lu.splice(0, t.lu.length, ...r.lu);
  V.dn = null;
  V.sel = null;
  swMsg('Change restored.');
  save();
  render();
}
// Liste des remplaçants.
function benchOf(t) {
  return t.sq.map((_, i) => i).filter((i) => !t.lu.includes(i) && !t.sq[i].rv);
}
// RÉSERVE : jusqu'à 15 joueurs de plus, ni titulaires ni remplaçants (p.rv = 1). Indisponibles en match,
// ils restent payés et peuvent être rappelés, échangés avec un joueur de l'effectif ou prêtés.
const RVMAX = 15,
  sqN = (t) => t.sq.filter((p) => !p.rv).length,
  rvN = (t) => t.sq.filter((p) => p.rv).length;
// Meilleur remplaçant pour un poste donné.
function bestIn(t, k) {
  const s = slots(t.form);
  let b = null,
    v = -1;
  benchOf(t).forEach((i) => {
    const e = eff(t, i, s[k], k);
    if (e > v) {
      v = e;
      b = i;
    }
  });
  return b;
}
// Meilleur poste libre pour un joueur donné.
function bestSlot(t, i) {
  const s = slots(t.form);
  let b = 0,
    v = -1e9;
  t.lu.forEach((o, k) => {
    const g = eff(t, i, s[k], k) - eff(t, o, s[k], k);
    if (g > v) {
      v = g;
      b = k;
    }
  });
  return b;
}
// Suggestion d'échange (bouton « Suggérer »).
function sugSw() {
  const t = me(),
    s = slots(t.form);
  let w = 0,
    v = 1e9;
  t.lu.forEach((i, k) => {
    const e = eff(t, i, s[k], k);
    if (e < v) {
      v = e;
      w = k;
    }
  });
  const c = bestIn(t, w);
  if (c == null) {
    swMsg('No substitute available.');
    return render();
  }
  const g = eff(t, c, s[w], w) - v;
  if (g <= 0) {
    V.sug = null;
    swMsg('No substitute would do better for now.');
    return render();
  }
  V.sug = [t.lu[w], c];
  swMsg(
    'Suggestion: ' +
      t.sq[c].n +
      ' to replace ' +
      t.sq[t.lu[w]].n +
      ' (+' +
      Math.round(g) +
      ' efficiency).',
  );
  render();
}
// Ferme l'astuce du glisser-déposer pour de bon.
function dndOk() {
  try {
    localStorage.setItem('gm_dndh', '1');
  } catch (e) {}
  V.dh = 1;
  render();
}
// Petits badges ajoutés aux cartes : poste inadapté, moral (flèches vertes/orange/rouges).
function pcx(p, k, st, M) {
  const t = me(),
    s = slots(t.form);
  let b = '';
  if (st) {
    if (p.p != s[k])
      b += '<span class="opb" title="Out of position: this player is less effective (−25%)">OP</span>';
    if (p.inj) b += '<span class="opb bl" title="Injured">INJ</span>';
    else if ((p.e ?? 100) < 40)
      b += '<span class="opb fat" title="Tired: he loses effectiveness">TIR</span>';
  }
  let m = '';
  if (M) {
    const v = p.mo ?? 60;
    m = `<span class="mrl ${v > 60 ? 'up' : v < 50 ? 'dn' : 'eq'}" title="Morale ${Math.round(v)} %"></span>`;
  }
  return (b ? `<span class="bdg">${b}</span>` : '') + m;
}
// Classes CSS d'une carte (sélectionnée, en échange, suggérée).
function clsOf(i) {
  const sw = V.swp || [],
    sg = V.sug || [];
  return (V.sel === i ? 'sel ' : '') + (sw.includes(i) ? 'swp ' : '') + (sg.includes(i) ? 'sug ' : '');
}
// Dessine le terrain de l'onglet Tactique, avec des cartes joueurs.
function tacPitch(t, s) {
  const L =
    '<i style="left:1%;top:1.5%;right:1%;bottom:1.5%"></i><i style="left:50%;top:1.5%;bottom:1.5%;border-width:0 0 0 2px"></i><i style="left:50%;top:50%;width:17%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%)"></i><i style="left:1%;top:26%;width:15%;height:48%"></i><i style="right:1%;top:26%;width:15%;height:48%"></i>';
  const cs = t.lu
    .map((li, k) => {
      const p = t.sq[li],
        q = pos(t, k, 0),
        X = (0.09 + (q[0] - 0.05) * 1.1) * 100,
        Y = q[1] * 100,
        col = p.p == 'GK' ? '#e0a526' : p.p == 'DEF' ? '#3b8fe8' : p.p == 'MID' ? '#2fb36b' : '#e5484d';
      return `<div class="tpc ${clsOf(li)}${p.p != s[k] ? 'bad' : ''}" data-i="${li}" draggable="true" onclick="pick(${li})" style="left:${X.toFixed(1)}%;top:${Y.toFixed(1)}%;border-top:3px solid ${col}${phBg(p)}">${capB(p)}<b class="o">${p.o}</b><span class="ps" style="color:${col}">${p.p}</span><span class="pn">${p.n
        .split(' ')
        .map((w, i, a) => (i < a.length - 1 ? w[0] + '.' : w))
        .join(' ')}</span>${pcx(p, k, 1, false)}<span class="pci" role="button" aria-label="View profile" title="View the player's profile" onclick="event.stopPropagation();prof('sq',${li})" ondragstart="event.preventDefault()">i</span></div>`;
    })
    .join('');
  return `<div class="tpt" data-z="st">${L}${cs}</div>`;
}
// Rend une carte déplaçable (attribut draggable).
function dgi(h, i) {
  return h.replace(/^<div /, `<div data-i="${i}" draggable="true" `);
}
// Affiche l'effectif : terrain, titulaires et remplaçants sous forme de cartes.
function squadCards() {
  const t = me(),
    s = slots(t.form),
    bn = benchOf(t),
    M = V.tab == 'match' && !!V.m && !V.m.done,
    sw = V.swp || [],
    sg = V.sug || [],
    cl = (i) => (V.sel === i ? 'sel ' : '') + (sw.includes(i) ? 'swp ' : '') + (sg.includes(i) ? 'sug ' : '');
  let hint = '';
  try {
    if (!V.dh && localStorage.getItem('gm_dndh') != '1')
      hint = `<div class="swm" id="dndh"><span>Tip:</span> drag a player onto another to swap them (or tap both). <button onclick="dndOk()" style="padding:1px 8px">OK</button></div>`;
  } catch (e) {}
  const dn =
    V.dn && V.dn.k === (V.m ? V.m.min : -1) && Math.abs(V.dn.d) >= 0.05
      ? ` <span class="tdn ${V.dn.d > 0 ? 'up' : 'dn'}">${V.dn.d > 0 ? '+' : '−'}${nf1(Math.abs(V.dn.d))}</span>`
      : '';
  const cu = canUndo(),
    cr = canRedo(),
    h = swH(),
    lu = h.u[h.u.length - 1],
    ut =
      lu && lu.cons
        ? 'A substitution already made in the match cannot be undone'
        : 'Undo the last change';
  return `<div class="card${M ? ' sqm' : ''}" id="sqbox"><div class="ctl" style="justify-content:space-between"><span><span class="mu">Starters</span> <span class="mu" style="margin-left:8px">Team rating</span> <b>${nf1(teamNote(t))}</b>${dn}</span><span class="ctl"><button onclick="undoSw()" ${cu ? '' : 'disabled'} title="${ut}" style="padding:2px 8px">Undo</button><button onclick="redoSw()" ${cr ? '' : 'disabled'} title="Restore the undone change" style="padding:2px 8px">Redo</button>${M ? '<button onclick="sugSw()" style="padding:2px 8px" title="Suggests the best substitute">Suggest</button>' : ''}${vwBtn()}</span></div>${V.swm ? `<div class="swm" id="swm">${V.swm}</div>` : ''}${hint}<div class="pg${V.vw == 'l' ? ' l' : ''}" id="zst" data-z="st">${t.lu.map((i, k) => dgi(pc(t.sq[i], cl(i) + (t.sq[i].p != s[k] ? 'bad' : ''), `pick(${i})`, pcx(t.sq[i], k, 1, M)), i)).join('')}</div><div class="mu" style="margin-top:8px">Substitutes</div>${fbar()}<div class="pg${V.vw == 'l' ? ' l' : ''}" id="zbn" data-z="bn" style="min-height:44px">${fl(
    bn.map((i) => [t.sq[i], i]),
  )
    .map(([p, i]) => dgi(pc(p, cl(i), `pick(${i})`, pcx(p, -1, 0, M)), i))
    .join(
      '',
    )}</div><div class="mu" style="margin-top:6px">Drag a player onto another to swap (starter ↔ substitute), or tap two of them. Double-click: puts the player in the best spot. ★ = character from the series · <i class="fic" title="Fictional content, invented for this game (not in the series)">✦</i> = fictional content.</div></div>`;
}
(function () {
  let src = null,
    tip = null;
  const T = () => me(),
    card = (e) => (e.target && e.target.closest ? e.target.closest('[data-i]') : null),
    zone = (e) => (e.target && e.target.closest ? e.target.closest('[data-z]') : null);
  function ok(a, b) {
    const t = T(),
      s = slots(t.form),
      ka = t.lu.indexOf(a),
      kb = t.lu.indexOf(b);
    if (a == b || (ka < 0 && kb < 0)) return null;
    if (ka < 0) return t.sq[a].p == s[kb];
    if (kb < 0) return t.sq[b].p == s[ka];
    return t.sq[a].p == s[kb] && t.sq[b].p == s[ka];
  }
  function clr() {
    document
      .querySelectorAll('.dz-ok,.dz-w,.dgs,.dz-on,.dz-hv')
      .forEach((e) => e.classList.remove('dz-ok', 'dz-w', 'dgs', 'dz-on', 'dz-hv'));
    if (tip) {
      tip.remove();
      tip = null;
    }
  }
  function mark() {
    if (src == null) return;
    const t = T();
    document.querySelectorAll('[data-i]').forEach((c) => {
      const j = +c.dataset.i;
      if (j == src) {
        c.classList.add('dgs');
        return;
      }
      const r = ok(src, j);
      if (r === null) return;
      c.classList.add(r ? 'dz-ok' : 'dz-w');
    });
    document
      .querySelectorAll('[data-z="' + (t.lu.includes(src) ? 'bn' : 'st') + '"]')
      .forEach((z) => z.classList.add('dz-on'));
  }
  function resolve(e) {
    const t = T();
    if (src == null) return null;
    const c = card(e);
    if (c) {
      const j = +c.dataset.i;
      return ok(src, j) === null ? null : j;
    }
    const z = zone(e);
    if (!z) return null;
    if (z.dataset.z == 'st' && !t.lu.includes(src)) return t.lu[bestSlot(t, src)];
    if (z.dataset.z == 'bn' && t.lu.includes(src)) {
      const k = t.lu.indexOf(src);
      return bestIn(t, k);
    }
    return null;
  }
  function prev(a, b) {
    const t = T(),
      s = slots(t.form),
      ka = t.lu.indexOf(a),
      kb = t.lu.indexOf(b);
    if (a == b || (ka < 0 && kb < 0)) return '';
    const lu = t.lu.slice();
    if (ka >= 0 && kb >= 0) {
      lu[ka] = b;
      lu[kb] = a;
    } else if (ka >= 0) lu[ka] = b;
    else lu[kb] = a;
    const n0 = teamNote(t),
      n1 = teamNote(t, lu),
      d = n1 - n0,
      w = [];
    lu.forEach((i, k) => {
      if (t.sq[i].p != s[k] && (i == a || i == b)) w.push(t.sq[i].n.split(' ').pop() + ' out of position (−25%)');
    });
    const cons = (ka < 0 || kb < 0) && liveNow();
    return (
      `<b>${t.sq[a].n}</b> ↔ <b>${t.sq[b].n}</b><br>Team rating ${nf1(n0)} → <b>${nf1(n1)}</b> (${d >= 0 ? '+' : '−'}${nf1(Math.abs(d))})` +
      (w.length ? '<br>Warning: ' + w.join('<br>Warning: ') : '') +
      (cons ? `<br>Substitutions left: ${V.sub} → ${Math.max(0, V.sub - 1)}` : '')
    );
  }
  document.addEventListener('pointerdown', () => {
    DND.on = 0;
  });
  document.addEventListener('dragstart', (e) => {
    const c = card(e);
    if (!c) {
      return;
    }
    src = +c.dataset.i;
    DND.on = 1;
    DND.t = Date.now();
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(src));
    } catch (_) {}
    mark();
  });
  document.addEventListener('dragover', (e) => {
    if (src == null) return;
    if (!document.querySelector('.dz-ok,.dz-w')) mark();
    const j = resolve(e);
    document.querySelectorAll('.dz-hv').forEach((x) => x.classList.remove('dz-hv'));
    if (j == null) return;
    e.preventDefault();
    try {
      e.dataTransfer.dropEffect = 'move';
    } catch (_) {}
    const c = document.querySelector('[data-i="' + j + '"]');
    if (c) c.classList.add('dz-hv');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'dgtip';
      document.body.appendChild(tip);
    }
    tip.innerHTML = prev(src, j);
    tip.style.left = Math.min(innerWidth - 270, e.clientX + 16) + 'px';
    tip.style.top = Math.min(innerHeight - 120, e.clientY + 16) + 'px';
  });
  document.addEventListener('drop', (e) => {
    if (src == null) return;
    const j = resolve(e);
    const a = src;
    src = null;
    DND.on = 0;
    clr();
    if (j == null) return;
    e.preventDefault();
    doSwap(a, j);
  });
  document.addEventListener('dragend', () => {
    src = null;
    DND.on = 0;
    clr();
    if (DND.sk) {
      DND.sk = 0;
      render();
    }
  });
})();
// Page d'équipe (appelle squadCards).
function squad() {
  return squadCards() + (V.tab == 'match' ? '' : rvCard());
}
// ----- Réserve : actions (hors match uniquement) -----
const rvLive = () => V.tab == 'match' && !!V.m && !V.m.done;
// Envoie un joueur de l'effectif (ni titulaire ni prêté) en réserve.
function toRv(i) {
  const t = me(),
    p = t.sq[i];
  let e = '';
  if (!p) return;
  if (rvLive()) e = 'Not possible during a match.';
  else if (p.ln) e = 'A loaned player cannot go to the reserves.';
  else if (t.lu.includes(i)) e = 'A starter cannot go to the reserves: replace him first.';
  else if (p.rv) e = 'This player is already in the reserves.';
  else if (rvN(t) >= RVMAX) e = 'Reserves full (' + RVMAX + ' players).';
  else if (sqN(t) <= 8) e = 'Squad too small: keep at least 8 players outside the reserves.';
  if (e) {
    V.pn = e;
    return render();
  }
  p.rv = 1;
  V.pn = p.n + ' joins the reserves.';
  V.sel = null;
  save();
  render();
}
// Rappelle un joueur de la réserve : il devient remplaçant.
function fromRv(i) {
  const t = me(),
    p = t.sq[i];
  if (!p || !p.rv) return;
  let e = '';
  if (rvLive()) e = 'Not possible during a match.';
  else if (sqN(t) >= 15) e = 'Squad full (15 players): swap him with a squad player.';
  else if (!lgCan(t, p)) e = lgNo(p);
  if (e) {
    V.pn = e;
    return render();
  }
  delete p.rv;
  V.rsel = null;
  V.pn = p.n + ' is recalled: he is a substitute.';
  save();
  render();
}
// Touche un joueur de la réserve : il est sélectionné pour être échangé.
function rvPick(i) {
  V.sel = null;
  V.rsel = V.rsel === i ? null : i;
  render();
}
// Échange un joueur de la réserve (a) avec un joueur de l'effectif (b) : titulaire ou remplaçant.
function rvSwap(a, b) {
  const t = me(),
    pa = t.sq[a],
    pb = t.sq[b];
  V.rsel = null;
  if (!pa || !pb || !pa.rv || pb.rv) return render();
  if (rvLive() || pb.ln) {
    V.pn = rvLive() ? 'Not possible during a match.' : 'A loaned player cannot go to the reserves.';
    return render();
  }
  t.sq[a] = pb;
  t.sq[b] = pa;
  delete pa.rv;
  pb.rv = 1;
  V.sel = null;
  V.pn = pa.n + ' takes the place of ' + pb.n + ' (sent to the reserves).';
  save();
  render();
}
// Encadré « Réserve » de l'équipe.
function rvCard() {
  if (!S || !me() || !me().sq) return '';
  const t = me(),
    L = t.sq.map((p, i) => [p, i]).filter(([p]) => p.rv),
    sel = V.rsel != null && t.sq[V.rsel] && t.sq[V.rsel].rv ? V.rsel : null;
  return `<div class="card rvc"><div class="ctl" style="justify-content:space-between"><span><b>Reserves</b>${hp('rsv')} <span class="mu" style="margin-left:8px">${L.length}/${RVMAX}</span></span></div><div class="mu" style="margin:4px 0 8px">Neither starters nor substitutes: unavailable for matches. ${sel != null ? '<b>Tap a squad player to swap him with ' + t.sq[sel].n + '.</b>' : 'Tap a reserve player to swap him with a squad player. To send a substitute there, open his profile (ⓘ).'}</div>${L.length ? `<div class="pg">${L.map(([p, i]) => `<div class="rvw">${pc(p, sel === i ? 'sel ' : '', `rvPick(${i})`)}<div class="ctl" style="justify-content:center;margin-top:4px"><button onclick="fromRv(${i})">Recall</button></div></div>`).join('')}</div>` : '<div class="mu">No players in the reserves.</div>'}</div>`;
}
// Section « Réserve » de la fiche d'un joueur de l'équipe.
function rvSec(p, i) {
  if (!S || !me().sq[i]) return '';
  const t = me();
  if (p.rv)
    return `<h2>Reserves</h2><div class="mu">This player is in the reserves: unavailable for matches.</div><button style="margin-top:6px" onclick="fromRv(${i})">Recall to the squad (substitute)</button>`;
  if (p.ln || t.lu.includes(i)) return '';
  return `<h2>Reserves</h2><button onclick="toRv(${i})">Send to the reserves (${rvN(t)}/${RVMAX})</button>`;
}
// Tableau du classement de la League.
function table() {
  if (S.ctx == 'C') return tableG();
  return champView();
}
// ===== Page Championnat (Ligue) : classement + panneau latéral =====
// Pastilles de forme (5 derniers matchs).
const chForm = (t) =>
  `<span class="chf">${(t.fm || [])
    .map((r) => `<i class="${r}" title="${r == 'V' ? 'Win' : r == 'N' ? 'Draw' : 'Defeat'}"></i>`)
    .join('')}</span>`;
// Les 3 meilleurs d'une statistique dans un groupe de joueurs [joueur, club].
function chTop(pool, k, n = 3) {
  const v = (p) => (k == 'rt' ? (p.rp && p.rp.length ? p.rp.reduce((a, b) => a + b, 0) / p.rp.length : 0) : rkV(p, k));
  return pool
    .map(([p, t]) => [p, t, v(p)])
    .filter((x) => x[2] > 0)
    .sort((a, b) => b[2] - a[2] || b[0].o - a[0].o)
    .slice(0, n);
}
// Bloc « Leaders » : titre + 3 premiers.
function chLd(ti, ic, pool, k, withClub) {
  const L = chTop(pool, k);
  return `<div class="chl"><div class="chlt"><svg class="ic" width="16" height="16" aria-hidden="true"><use href="#${ic}"/></svg>${ti}</div>${
    L.map(
      ([p, t, v], i) =>
        `<div class="chlr"><span class="chnu">${i + 1}</span><span class="chpl">${withClub ? t.em + ' ' : ''}${p.n}</span><b>${k == 'rt' ? v.toFixed(1) : v}</b></div>`,
    ).join('') || '<div class="chlr mu">–</div>'
  }</div>`;
}
// Évolution au classement de la Ligue depuis la dernière journée jouée.
// S.rkh = { k: saison et journée, cur: classement actuel, prev: classement après la journée précédente }
function rkOrder() {
  // Rangés division par division : l'écart de place se compte dans la division du club.
  return S.teams
    .slice()
    .sort((a, b) => dvOf(a) - dvOf(b) || b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf)
    .map((t) => t.name);
}
function rkTick() {
  if (!S || S.ctx == 'C' || !S.teams) return;
  const k = (S.season || 1) * 1000 + (S.md || 0), // journée de Ligue terminée
    h = S.rkh;
  if (h && h.k == k) return;
  const cur = {};
  rkOrder().forEach((n, i) => (cur[n] = i + 1));
  S.rkh = { k, cur, prev: h && k > h.k && Math.floor(h.k / 1000) == Math.floor(k / 1000) ? h.cur : null };
}
function rkMv(n) {
  if (S.ctx == 'C') return '';
  rkTick();
  const h = S.rkh,
    a = h && h.prev && h.prev[n],
    b = h && h.cur[n];
  const d = a && b ? a - b : 0;
  return d > 0
    ? `<span class="rkm up" title="${d} place${d > 1 ? 's' : ''} won${d > 1 ? 's' : ''} since the last matchday">▲ +${d}</span>`
    : d < 0
      ? `<span class="rkm dn" title="${-d} place${d < -1 ? 's' : ''} lost${d < -1 ? 's' : ''} since the last matchday">▼ −${-d}</span>`
      : '<span class="rkm eq" title="Same place as after the previous matchday">=</span>';
}
// Page complète du championnat.
function champView() {
  // Division affichée : celle du club, ou une autre choisie avec les onglets.
  const dv = V.dvv && V.dvv >= 1 && V.dvv <= DVN ? V.dvv : dvOf(me()),
    dvn = S.teams.filter((t) => !t.nat && dvOf(t) == dv).length;
  const o = S.teams
      .map((t, i) => [t, i])
      .filter(([t]) => !t.nat && dvOf(t) == dv)
      .sort((a, b) => b[0].pts - a[0].pts || b[0].gf - b[0].ga - (a[0].gf - a[0].ga) || b[0].gf - a[0].gf),
    my = me(),
    // Position et adversaires se lisent toujours dans sa propre division, même en regardant une autre.
    om =
      dv == dvOf(my)
        ? o
        : S.teams
            .map((t, i) => [t, i])
            .filter(([t]) => !t.nat && dvOf(t) == dvOf(my))
            .sort((a, b) => b[0].pts - a[0].pts || b[0].gf - b[0].ga - (a[0].gf - a[0].ga) || b[0].gf - a[0].gf),
    pos = om.findIndex(([t]) => t == my) + 1,
    obj = S.obj || 0,
    all = [],
    mine = [];
  S.teams.forEach((t) =>
    (t.sq || []).filter(Boolean).forEach((p) => {
      if (!t.nat && dvOf(t) == dv) all.push([p, t]);
      if (t == my) mine.push([p, t]);
    }),
  );
  let nx = null;
  try {
    nx = calList().find((e) => !e.played && e.c == S.ctx);
  } catch (e) {}
  const rows = o
      .map(([t, i], k) => {
        // Zones : montée possible (3 premiers, sauf en Supernova League), descente (3 derniers, sauf en Ligue Académie).
        const zu = dv > 1 && k < DVUP,
          zd = dv < DVN && k >= dvn - DVDN,
          z = zu ? 'chu' : zd ? 'chd' : k == 0 ? 'ch1' : '',
          zt = zu ? 'Promotion zone (licence required)' : zd ? 'Relegation zone' : k == 0 ? 'Leader' : '';
        return `<tr data-fk="tm:${t.name}" class="${i == S.t ? 'me' : ''}"><td><span class="chk ${z}${dv == dvOf(my) && obj && k + 1 <= obj ? ' chob' : ''}" title="${zt}${dv == dvOf(my) && obj && k + 1 <= obj ? (zt ? ' · ' : '') + 'Board objective' : ''}">${k + 1}</span></td><td class="chc"${i == S.t ? '' : ` data-n="${mkEsc(t.name)}" onclick="opOpen(this.dataset.n)" style="cursor:pointer" title="View the club's profile"`}>${t.em} <b>${t.name}</b>${ft(t.name)}${rkMv(t.name)}</td><td>${t.pl}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf}</td><td>${t.ga}</td><td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td class="chpt">${t.pts}</td><td class="chfc">${chForm(t)}</td></tr>`;
      })
      .join(''),
    cards = (k) => mine.reduce((a, [p]) => a + rkV(p, k), 0),
    dtabs = `<div class="dvtb" role="tablist">${[1, 2, 3, 4, 5, 6].map((d) => `<button role="tab" aria-selected="${d == dv}" class="${d == dv ? 'on' : ''}${d == dvOf(my) ? ' me' : ''}" onclick="V.dvv=${d};render()">${DIVS[d][0]}</button>`).join('')}</div>`,
    left = `<div class="card chm">${dtabs}<div class="chmh"><img class="tl" src="${LGL}" alt="Galactik League"><b>${dvName(dv)}</b>${hp('chm')}<span class="chlg">${dv > 1 ? '<i class="chu"></i>Promotion (licence required)' : ''}${dv < DVN ? '<i class="chd"></i>Relegation' : ''}${dv == dvOf(my) ? `<i class="cho"></i>Board objective (top ${obj})` : ''}</span></div><div class="chtw"><table class="cht"><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th>Form</th></tr>${rows}</table></div></div>`,
    ap = `<div class="card chs"><b>League overview</b><div class="chap"><div><span>Position</span><b>${pos}${pos % 10 == 1 && pos % 100 != 11 ? 'st' : pos % 10 == 2 && pos % 100 != 12 ? 'nd' : pos % 10 == 3 && pos % 100 != 13 ? 'rd' : 'th'}</b></div><div><span>Pts</span><b>${my.pts}</b></div><div><span>DB</span><b>${my.gf - my.ga > 0 ? '+' : ''}${my.gf - my.ga}</b></div><div class="chap2"><span>Recent form</span>${chForm(my)}</div></div>${
      nx
        ? `<div class="chnx"><span>Next match</span><b>${nx.opp.em} ${nx.opp.name}</b><span class="mu">${fmtDay(nx.day)} · ${nx.c == 'C' ? GEN : nx.h ? 'Home' : 'Away'}</span></div>`
        : ''
    }</div>`,
    cl = `<div class="card chs"><b>Leaders of ${my.name}</b>${hp('chm2')}<div class="chlg2">${chLd('Goals', 'i-ball', mine, 'g')}${chLd('Assists', 'i-footr', mine, 'a')}${chLd('Average rating', 'i-star', mine, 'rt')}${chLd('Players of the match', 'i-medal', mine, 'mm')}</div><div class="chcd"><span><i class="cy" style="background:#ff8a3b"></i>Sin bins <b>${cards('ex') + cards('yc') + cards('rc')}</b></span></div></div>`,
    ll = `<div class="card chs"><b>League leaders</b><div class="chlg2">${chLd('Goals', 'i-ball', all, 'g', 1)}${chLd('Assists', 'i-footr', all, 'a', 1)}${chLd('Players of the match', 'i-medal', all, 'mm', 1)}${chLd('Saves', 'i-glove', all.filter(([p]) => p.p == 'GK'), 'sv', 1)}</div></div>`,
    op = (() => {
      try {
        const L = calList()
          .filter((e) => !e.played && e.c == S.ctx)
          .slice(0, 3);
        if (!L.length) return '';
        return `<div class="card chs"><b>Opponent tracking</b>${L.map((e) => {
          const t = e.opp,
            r = om.findIndex(([x]) => x == t) + 1;
          return `<div class="chop"><span>${t.em} <b>${t.name}</b></span><span class="mu">${r}e · ${t.pts} pts</span>${chForm(t)}</div>`;
        }).join('')}</div>`;
      } catch (e) {
        return '';
      }
    })();
  return `<div class="fvw"><div class="chg">${left}<div class="chrt">${ap}${cl}${ll}${op}</div></div></div>`;
}
// Tableau des groupes de la Cup.
function tableG() {
  return (
    `<div class="card tcard" style="align-items:center"><img class="tl" src="${LGC}" alt="Galactik Cup" style="height:90px"><div><b>Galactik Cup · Group stage</b><div class="mu">The top 2 of each group qualify for the quarter-finals.</div></div></div>` +
    [0, 1, 2, 3]
      .map((g) => {
        const o = stdg(
          S.teams
            .map((t, i) => [t, i])
            .filter(([t]) => t.g === g)
            .map((x) => x[0]),
        );
        return (
          `<div class="card"><b>Group ${GN[g]}</b> <span class="mu">· the top 2 qualify</span><table><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>` +
          o
            .map(
              (t, k) =>
                `<tr class="${t == me() ? 'me' : ''}" style="${k < 2 ? '' : 'opacity:.7'}"><td>${k + 1}</td><td>${t.em} ${t.name}${ft(t.name)}</td><td>${t.pl}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf - t.ga}</td><td>${t.pts}</td></tr>`,
            )
            .join('') +
          '</table></div>'
        );
      })
      .join('')
  );
}

// ======================================================================
// INSTALLATION SUR PC (PWA) ET FICHIER ZIP
// ======================================================================
// Interrupteur : mettre 1 pour réactiver le bouton « Télécharger / installer sur PC » du menu
// (désactivé pour l'instant).
const PCON = 0; /* passer à 1 pour réactiver le bouton Télécharger / installer sur PC */
// Mémorise l'invitation d'installation proposée par le navigateur.
let PWA = null;
// Vrai si le jeu est déjà lancé comme une application installée.
const PWAS = () => {
  try {
    return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  } catch (e) {
    return false;
  }
};
try {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    PWA = e;
  });
  addEventListener('appinstalled', () => {
    PWA = null;
    V.ins = 0;
    try {
      render();
    } catch (e) {}
  });
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol))
    navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) {}

// Table de calcul d'une somme de contrôle (CRC32), nécessaire pour fabriquer un fichier .zip.
const CRCT = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
// Calcule la somme de contrôle d'un fichier pour le zip.
const crc32 = (u) => {
  let c = -1;
  for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
// Fabrique un fichier .zip (sans bibliothèque externe) à partir d'une liste de fichiers.
function zipMake(fs) {
  const E = new TextEncoder(),
    ch = [],
    cd = [];
  let off = 0;
  const w = (n, v) => {
      const a = new Uint8Array(n);
      for (let i = 0; i < n; i++) a[i] = (v >>> (8 * i)) & 255;
      return a;
    },
    cat = (a) => {
      const o = new Uint8Array(a.reduce((x, y) => x + y.length, 0));
      let p = 0;
      a.forEach((y) => {
        o.set(y, p);
        p += y.length;
      });
      return o;
    };
  fs.forEach(([n, d]) => {
    const nb = E.encode(n),
      c = crc32(d),
      h = cat([
        w(4, 0x04034b50),
        w(2, 20),
        w(2, 0x0800),
        w(2, 0),
        w(2, 0),
        w(2, 0x21),
        w(4, c),
        w(4, d.length),
        w(4, d.length),
        w(2, nb.length),
        w(2, 0),
        nb,
      ]);
    ch.push(h, d);
    cd.push(
      cat([
        w(4, 0x02014b50),
        w(2, 20),
        w(2, 20),
        w(2, 0x0800),
        w(2, 0),
        w(2, 0),
        w(2, 0x21),
        w(4, c),
        w(4, d.length),
        w(4, d.length),
        w(2, nb.length),
        w(2, 0),
        w(2, 0),
        w(2, 0),
        w(2, 0),
        w(4, 0),
        w(4, off),
        nb,
      ]),
    );
    off += h.length + d.length;
  });
  const cdb = cat(cd);
  return cat([
    ...ch,
    cdb,
    w(4, 0x06054b50),
    w(2, 0),
    w(2, 0),
    w(2, fs.length),
    w(2, fs.length),
    w(4, cdb.length),
    w(4, off),
    w(2, 0),
  ]);
}
// Récupère le code de la page pour le mettre dans le zip « version PC » (assemble index.html, css
// et js en un seul fichier).
async function pcSrc() {
  // Le jeu est réparti en plusieurs fichiers : on les relit puis on les fusionne en UNE seule page,
  // pour que la version PC fonctionne sans dossier css/ ni js/.
  try {
    const get = async (u) => (await fetch(u)).text();
    let h = await get(location.href.split('#')[0].split('?')[0]);
    const links = [...h.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)];
    for (const m of links) { const css = await get(m[1]); h = h.replace(m[0], () => '<style>' + css + '</style>'); }
    const scr = [...h.matchAll(/<script src="((?:js)\/[^"]+)"><\/script>/g)];
    for (const m of scr) { const code = await get(m[1]); h = h.replace(m[0], () => '<script>' + code + '</scr' + 'ipt>'); }
    // Chargeur de langue : remplacé par les scripts de la langue en cours, intégrés dans la page.
    const lb = h.match(/<!--GFM-S-->[\s\S]*?<!--\/GFM-S-->/);
    if (lb && window.GFM_FILES) {
      let all = '<script>window.GFM_LANG=' + JSON.stringify(LANG()) + ';document.documentElement.lang=window.GFM_LANG</scr' + 'ipt>';
      for (const u of window.GFM_FILES) all += '<script>' + (await get(u)) + '</scr' + 'ipt>';
      h = h.replace(lb[0], () => all);
    }
    if (h.length > 200000 && h.includes('function render(')) return h;
  } catch (e) {}
  return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
}
// Prépare et télécharge le zip « version PC » (jeu + lanceur Windows).
async function pcDl() {
  V.pcm = 'Preparing the file…';
  render();
  try {
    const E = new TextEncoder(),
      h = await pcSrc(),
      bat =
        '@echo off\r\nset "F=%~dp0GalactikManager.html"\r\nfor %%B in ("%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe") do if exist %%B (start "" %%B --app="file:///%F:\\=/%" & exit /b)\r\nstart "" "%F%"\r\n',
      rd =
        'Galactik Manager (PC version)\r\n\r\n1. Extract all the contents of this zipped folder (right-click > Extract all).\r\n2. Double-click Lancer-GFM.bat: the game opens in its own window (Edge or Chrome), regardless of your default browser.\r\n   Without the launcher, just open GalactikManager.html.\r\n\r\nYour games are saved in this window. Remember to export them (Saves > Export) to keep them or move them to another device.\r\n\r\nFree fan game, inspired by Galactik Football.\r\n',
      z = zipMake([
        ['GalactikManager.html', E.encode(h)],
        ['Lancer-GFM.bat', E.encode(bat)],
        ['LISEZ-MOI.txt', E.encode(rd)],
      ]),
      b = new Blob([z], { type: 'application/zip' });
    const d = window.claude && window.claude.use ? window.claude.use('downloads') : null;
    let ok = 0;
    try {
      const x = await d;
      if (x) {
        await x.save({ filename: 'GalactikManager-PC.zip', data: b });
        ok = 1;
      }
    } catch (e) {
      if (e && e.code == 'declined') {
        V.pcm = 'Download cancelled.';
        render();
        return;
      }
    }
    if (!ok) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'GalactikManager-PC.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    V.pcm = 'File ready: extract the zipped folder then run Lancer-GFM.bat.';
  } catch (e) {
    V.pcm = 'The download failed. Try again or open the game in Chrome or Edge.';
  }
  render();
}
// Bouton « Installer » : déclenche l'installation de l'application par le navigateur.
function pwaI() {
  if (PWA) {
    const p = PWA;
    PWA = null;
    try {
      p.prompt();
    } catch (e) {
      V.ins = 1;
    }
  } else V.ins = 1;
}

// ======================================================================
// FEUILLE DE ROUTE AFFICHÉE DANS LE JEU
// ======================================================================
// CONTENU DE LA ROADMAP du menu d'accueil : [titre, description, statut]. Statuts : « Disponible
// (bêta) » ou « À venir ». Modifier ici pour mettre la feuille de route à jour.
const RMP = [
  ['Club artwork on the menu', 'A picture for each club on the “Continue career” tile: 12 of 14 clubs are ready, Vortex and Comet are still to come.', 'In progress'],
  ['New licence conditions', 'More requirements to go up a division, added over time (on top of the stadium and budget).', 'Coming soon'],
];

/* ===== Console de debug (admin) ===== */
// Verrou : la console n'existe qu'en développement (fichier local, localhost) ou sur un appareil où
// le mode développeur a été activé en ouvrant une fois le jeu avec #dev à la fin de l'adresse
// (#nodev le désactive). Dans l'application PC, elle est désactivée.
function dbgOk() {
  try {
    if (location.hash == '#dev') localStorage.setItem('gmdev', '1');
    if (location.hash == '#nodev') localStorage.removeItem('gmdev');
    if (window.__TAURI__) return false;
    return location.protocol == 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || localStorage.getItem('gmdev') == '1';
  } catch (e) {
    return false;
  }
}
// Historique de la console de débogage.
let DBGH = [],
  DBGI = 0;
// Écrit une ligne dans la console de débogage.
const dbgOut = (t, c) => {
  const o = document.getElementById('dbgo');
  if (!o) return;
  const d = document.createElement('div');
  d.textContent = t;
  if (c) d.style.color = c;
  o.appendChild(d);
  o.scrollTop = o.scrollHeight;
};
// Applique les « triches » de test actives (argent infini, joueurs toujours en forme).
function dbgTick() {
  if (!S) return;
  if (S.dbgInf && S.cash < 9e8) S.cash = 999999999;
  if (S.dbgGod) {
    try {
      me().sq.forEach((p) => {
        p.inj = 0;
        p.e = 100;
        p.mo = 100;
      });
    } catch (e) {}
  }
}
// Joue plusieurs journées automatiquement (pour tester).
function dbgSim(n) {
  let k = 0;
  while (k < n && S.md < S.fx.length) {
    ensureCtx();
    if (V.m && !V.m.done) return k;
    if (V.m && V.m.done) cont();
    startMD0();
    let g = 0;
    while (V.m && !V.m.done && g++ < 400) step();
    if (V.m && V.m.done) cont();
    k++;
  }
  return k;
}
// Liste de toutes les commandes de la console de débogage (help, money, sim…).
const DBGC = {
  help: {
    d: 'Command list',
    f: () =>
      Object.keys(DBGC)
        .filter((k) => !DBGC[k].h)
        .map((k) => k + ' — ' + DBGC[k].d)
        .join('\n'),
  },
  info: {
    d: 'Game state',
    f: () =>
      S
        ? `${me().name} · season ${S.season} · matchday ${S.md}/${S.fx.length} · ${money(S.cash)} · confidence ${S.conf}% · squad ${me().sq.length} · version ${GV}${S.dbgInf ? ' · infinite money' : ''}`
        : 'No game in progress.',
  },
  money: {
    d: 'money <n> | inf | off: sets the money, infinite money',
    f: (a) => {
      if (!S) return 'No game.';
      if (a[0] == 'inf') {
        S.dbgInf = 1;
        S.cash = 999999999;
        return 'Infinite money on.';
      }
      if (a[0] == 'off') {
        S.dbgInf = 0;
        return 'Infinite money off.';
      }
      const n = +a[0];
      if (isNaN(n)) return 'Usage: money <number> | inf | off';
      S.dbgInf = 0;
      S.cash = Math.round(n);
      return 'Money: ' + S.cash;
    },
  },
  add: {
    d: 'add <n>: adds (or removes) money',
    f: (a) => {
      const n = +a[0];
      if (!S || isNaN(n)) return 'Usage: add <number>';
      S.cash += Math.round(n);
      return 'Money: ' + S.cash;
    },
  },
  heal: {
    d: 'Heals, rests and remotivates the whole squad',
    f: () => {
      if (!S) return 'No game.';
      me().sq.forEach((p) => {
        p.inj = 0;
        p.e = 100;
        p.mo = 100;
      });
      return 'Squad healed.';
    },
  },
  boost: {
    d: 'boost <n>: +n rating for the whole squad',
    f: (a) => {
      const n = +a[0];
      if (!S || isNaN(n)) return 'Usage: boost <n>';
      me().sq.forEach((p) => (p.o = Math.max(30, Math.min(99, p.o + n))));
      return 'Rating changed by ' + n + ' for everyone.';
    },
  },
  ovr: {
    d: 'ovr <name> <rating>: sets a player\'s rating',
    f: (a) => {
      if (!S) return 'No game.';
      const n = +a[a.length - 1],
        q = a.slice(0, -1).join(' ').toLowerCase(),
        p = me().sq.find((x) => x.n.toLowerCase() == q) || me().sq.find((x) => x.n.toLowerCase().includes(q));
      if (!q || isNaN(n) || !p) return 'Player not found, or usage: ovr <name> <rating>';
      p.o = Math.max(30, Math.min(99, n));
      return p.n + ': rating ' + p.o;
    },
  },
  age: {
    d: 'age <n>: ages every player by n years',
    f: (a) => {
      const n = +a[0];
      if (!S || isNaN(n)) return 'Usage: age <n>';
      me().sq.forEach((p) => {
        ensure(p);
        p.age += n;
      });
      return 'Squad aged by ' + n + ' year(s).';
    },
  },
  conf: {
    d: 'conf <0-100>: board confidence',
    f: (a) => {
      const n = +a[0];
      if (!S || isNaN(n)) return 'Usage: conf <0-100>';
      S.conf = Math.max(0, Math.min(100, n));
      return 'Confidence: ' + S.conf;
    },
  },
  xp: {
    d: 'xp <n>: manager experience',
    f: (a) => {
      const n = +a[0];
      if (!S || isNaN(n)) return 'Usage: xp <n>';
      skXp(n);
      return 'Manager level: ' + skLv();
    },
  },
  day: {
    d: 'day <n>: advances n days (max 60)',
    f: (a) => {
      const n = Math.min(60, +a[0] || 0);
      if (!S || n < 1) return 'Usage: day <n>';
      for (let i = 0; i < n; i++) dayTick();
      return n + ' day(s) passed.';
    },
  },
  sim: {
    d: 'sim <n>: simulates n matchdays automatically',
    f: (a) => {
      const n = Math.max(1, Math.min(60, +a[0] || 1));
      if (!S) return 'No game.';
      const k = dbgSim(n);
      return (
        k +
        ' matchday(s) played.' +
        (V.m && !V.m.done ? ' A match is in progress: finish it first.' : '')
      );
    },
  },
  season: {
    d: 'Simulates the end of the season then moves on to the next',
    f: () => {
      if (!S) return 'No game.';
      if (V.m && !V.m.done) return 'A match is in progress: finish it first.';
      dbgSim(99);
      if (S.md >= S.fx.length) {
        newSeason0();
        return 'New season: ' + S.season;
      }
      return 'The season isn\'t over (cup in progress?).';
    },
  },
  mkt: {
    d: 'Refreshes the transfer market',
    f: () => {
      if (!S) return 'No game.';
      S.mkt = mkt();
      return 'Market refreshed (' + S.mkt.length + ' players).';
    },
  },
  youth: {
    d: 'Adds youngsters to the academy',
    f: () => {
      if (!S) return 'No game.';
      const n = acIntake(2, 1).length;
      return n + ' youngster(s) added to the academy.';
    },
  },
  mail: {
    d: 'mail <text>: sends a test mail',
    f: (a) => {
      if (!S) return 'No game.';
      mail('Test', a.join(' ') || 'Test message.');
      return 'Mail sent.';
    },
  },
  save: {
    d: 'Saves the game',
    f: () => {
      if (!S) return 'No game.';
      save();
      return 'Game saved.';
    },
  },
  reset: {
    d: 'reset confirm: abandons the current game | reset all: also erases every save',
    f: (a) => {
      if (a[0] == 'confirm') {
        S = null;
        V.m = null;
        V.menu = 1;
        save();
        render();
        return 'Game reset.';
      }
      if (a[0] == 'all' && a[1] == 'confirm') {
        try {
          Object.keys(localStorage)
            .filter((k) => /^gm/.test(k))
            .forEach((k) => localStorage.removeItem(k));
        } catch (e) {}
        S = null;
        V.m = null;
        V.menu = 1;
        render();
        return 'All game data has been erased.';
      }
      return 'Confirm with: reset confirm   or   reset all confirm';
    },
  },
  god: {
    d: 'god | god off: tireless players, never injured, maximum morale',
    f: (a) => {
      if (!S) return 'No game.';
      S.dbgGod = a[0] == 'off' ? 0 : 1;
      return S.dbgGod ? 'God mode on.' : 'God mode off.';
    },
  },
  setseason: {
    d: 'setseason <n>: sets the season number',
    f: (a) => {
      const n = Math.round(+a[0]);
      if (!S || !(n >= 1)) return 'Usage: setseason <n>';
      S.season = n;
      return 'Season: ' + n;
    },
  },
  setday: {
    d: 'setday <n>: sets the calendar day',
    f: (a) => {
      const n = Math.round(+a[0]);
      if (!S || !(n >= 0)) return 'Usage: setday <n>';
      S.day = n;
      return 'Day: ' + n;
    },
  },
  offer: {
    d: 'Forces a transfer offer for one of your players',
    f: () => {
      if (!S) return 'No game.';
      const n = S.mail.length;
      for (let i = 0; i < 4000 && S.mail.length == n; i++) {
        const m = Math.random;
        Math.random = () => m() * 0.01;
        try {
          genOffer();
        } finally {
          Math.random = m;
        }
      }
      return S.mail.length > n
        ? 'Offer generated (see the inbox).'
        : 'No offer possible (squad too small?).';
    },
  },
  export: {
    d: 'Copies the save (text) to the clipboard',
    f: () => {
      if (!S) return 'No game.';
      const t = ser();
      try {
        navigator.clipboard.writeText(t).catch(() => {});
      } catch (e) {}
      window.dbgLast = t;
      return 'Save exported (' + t.length + ' characters). Paste it somewhere to keep it.';
    },
  },
  import: {
    d: 'import <text>: loads an exported save',
    f: (a) => {
      const t = a.join(' ');
      if (!t) return 'Usage: import <exported text>';
      try {
        S = hyd(JSON.parse(t));
        mkSync();
        useT();
        natSyncAll();
        V.m = null;
        V.menu = 0;
        save();
        return 'Save imported.';
      } catch (e) {
        return 'Invalid text: ' + e.message;
      }
    },
  },
  unlock: {
    h: 1,
    d: '',
    f: () => {
      try {
        localStorage.setItem('gm_mk', '1');
      } catch (e) {}
      try {
        mkSync();
      } catch (e) {}
      return 'Secret flag on.';
    },
  },
  lock: {
    h: 1,
    d: '',
    f: () => {
      try {
        localStorage.removeItem('gm_mk');
      } catch (e) {}
      return 'Secret flag off (start a new game for it to take effect).';
    },
  },
  give: {
    d: 'give <name>: adds an existing player to your squad (no name: lists the matches)',
    f: (a) => {
      if (!S) return 'No game.';
      const q = slug(a.join(' '));
      if (!q) return 'Usage: give <player name>';
      const t = me(),
        pool = [];
      const add = (p, src, sq) => {
        if (p && p.n) pool.push({ p, src, sq });
      };
      S.teams.forEach((x) => x.sq.forEach((p) => add(p, x.name, x.sq)));
      if (S.alt && S.alt.teams) S.alt.teams.forEach((x) => x.sq.forEach((p) => add(p, x.name, x.sq)));
      (S.mkt || []).forEach((p) => add(p, 'Market', S.mkt));
      RARE.forEach((r) =>
        add({ n: r[0], p: r[1], o: r[2], e: 100, f: 75, g: 0, c: 1, rare: 1, og: r[3] }, 'Legend', null),
      );
      PRISM.forEach((r) => {
        const o = { n: r[0], p: r[1], o: r[2], e: 100, f: r[4] || 75, g: 0, c: 0, rare: 1, pr: 1, og: r[3] };
        if (r[5]) {
          o.age = r[5].a;
          o.pt = r[5].pt;
          o.ct = 3;
          o.mp = 0;
        }
        add(o, 'Legend', null);
      });
      let m = pool.filter((x) => slug(x.p.n) == q);
      if (!m.length) m = pool.filter((x) => slug(x.p.n).includes(q));
      const seen = new Set();
      m = m.filter((x) => (seen.has(x.p.n) ? 0 : seen.add(x.p.n)));
      if (!m.length) return 'No player named “' + a.join(' ') + '”.';
      if (m.length > 1)
        return (
          m.length +
          ' matches, be more specific:\n' +
          m
            .slice(0, 15)
            .map((x) => x.p.n + ' (' + x.p.p + ' ' + x.p.o + ' · ' + x.src + ')')
            .join('\n')
        );
      const x = m[0],
        mine = t.sq.some((y) => y.n == x.p.n);
      if (mine) return x.p.n + ' is already in your squad.';
      if (sqN(t) >= 15) return 'Squad full (15 players): free up a spot first.';
      const np = JSON.parse(JSON.stringify(x.p));
      if (x.sq && x.sq !== t.sq && x.sq.length > 9) {
        const i = x.sq.indexOf(x.p);
        if (i >= 0) {
          x.sq.splice(i, 1);
          if (x.sq === S.mkt) {
          } else {
            const tm = S.teams.concat(S.alt && S.alt.teams ? S.alt.teams : []).find((z) => z.sq === x.sq);
            if (tm) autoLU(tm);
          }
        }
      }
      np.inj = 0;
      np.sus = 0;
      np.e = 100;
      np.mo = np.mo || 100;
      t.sq.push(np);
      ensure(np);
      join(np, t);
      autoLU(t);
      save();
      return np.n + ' (' + np.p + ' · rating ' + np.o + ') joins ' + t.name + '.';
    },
  },
  retire: {
    d: 'retire <name>: makes a player in your squad retire (farewell ceremony)',
    f: (a) => {
      if (!S) return 'No game.';
      const q = a.join(' ').toLowerCase(),
        t = me(),
        p = t.sq.find((x) => x.n.toLowerCase() == q) || t.sq.find((x) => x.n.toLowerCase().includes(q));
      if (!q || !p) return 'Player not found: retire <name>';
      if (sqN(t) <= 8) return 'Squad too small.';
      rtOne(t, p, 1);
      return p.n + ' retires.';
    },
  },
  title: {
    d: 'title <key>: gives a team title (champ, cup, inv, att, def, dyn, ret, cos, cc, fan)',
    f: (a) => {
      if (!S) return 'No game.';
      if (!TTN[a[0]]) return 'Keys: ' + Object.keys(TTN).join(', ');
      addTt(a[0], 'L');
      return 'Title added.';
    },
  },
  clear: {
    d: 'Clears the console',
    f: () => {
      const o = document.getElementById('dbgo');
      if (o) o.innerHTML = '';
      return '';
    },
  },
  close: {
    d: 'Closes the console',
    f: () => {
      dbgToggle(0);
      return '';
    },
  },
};
// Exécute une commande tapée dans la console.
function dbgRun(line) {
  const t = line.trim().split(/\s+/),
    c = (t.shift() || '').toLowerCase();
  if (!c) return;
  dbgOut('> ' + line, '#9ad');
  const k = DBGC[c];
  if (!k) {
    dbgOut('Unknown command. Type help.', '#f88');
    return;
  }
  try {
    const r = k.f(t);
    if (r) dbgOut(r);
    if (c != 'clear' && c != 'close' && c != 'help' && c != 'info') {
      dbgTick();
      try {
        render();
      } catch (e) {}
    }
  } catch (e) {
    dbgOut('Error: ' + e.message, '#f88');
  }
}
// Ouvre ou ferme la console.
function dbgToggle(on) {
  let d = document.getElementById('dbg');
  if (!d) {
    d = document.createElement('div');
    d.id = 'dbg';
    d.innerHTML =
      '<div id="dbgo"></div><input id="dbgi" autocomplete="off" spellcheck="false" placeholder="Commande… (help)">';
    document.body.appendChild(d);
    const i = d.querySelector('input');
    i.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key == 'Enter') {
        const v = i.value;
        if (v.trim()) {
          DBGH.push(v);
          DBGI = DBGH.length;
        }
        i.value = '';
        dbgRun(v);
      } else if (e.key == 'ArrowUp') {
        if (DBGI > 0) DBGI--;
        i.value = DBGH[DBGI] || '';
        e.preventDefault();
      } else if (e.key == 'ArrowDown') {
        if (DBGI < DBGH.length) DBGI++;
        i.value = DBGH[DBGI] || '';
        e.preventDefault();
      } else if (e.key == 'Escape' || e.key == '²' || e.key == '`') {
        e.preventDefault();
        dbgToggle(0);
      }
    });
    dbgOut('Debug console — type help for the list of commands.', '#7f7');
  }
  if (on === undefined) {
    d.style.display = d.style.display == 'flex' ? 'none' : 'flex';
  } else d.style.display = on ? 'flex' : 'none';
  if (d.style.display == 'flex') setTimeout(() => d.querySelector('input').focus(), 30);
}
addEventListener(
  'keydown',
  (e) => {
    if (
      dbgOk() &&
      (e.key == '²' || e.key == '`' || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() == 'd')) &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')
    ) {
      e.preventDefault();
      dbgToggle();
    }
  },
  true,
);

/* ===== Retours (bugs / idées) & infos sauvegardes ===== */

// ======================================================================
// SIGNALER UN BUG OU UNE IDÉE
// ======================================================================
// Adresse du dépôt GitHub pour les retours (laisser vide : détectée automatiquement sur GitHub
// Pages).
const FBX = '';
// Garde les dernières erreurs de la page, jointes aux rapports de bug.
const JERR = [];
addEventListener('error', (e) => {
  JERR.push(String(e.message || '').slice(0, 120));
  if (JERR.length > 3) JERR.shift();
});
// Trouve le dépôt GitHub où envoyer les retours.
function fbRepo() {
  if (FBX) return FBX;
  const m = location.hostname.match(/^([^.]+)\.github\.io$/),
    p = location.pathname.split('/')[1];
  return m && p ? m[1] + '/' + p : '';
}
// Prépare le titre et le texte du rapport (avec version, écran, dernières erreurs).
function fbText() {
  const t = V.fbt || 'Bug',
    inf = V.fbi !== 0,
    L = [(V.fbm || '').trim() || '(describe the problem or the idea here)'];
  if (inf) {
    let g = 'no game in progress';
    try {
      if (S)
        g =
          me().name +
          ' · season ' +
          S.season +
          ' · matchday ' +
          (S.md + 1) +
          '/' +
          S.fx.length +
          ' · mode ' +
          (S.mode || 'L');
    } catch (e) {}
    L.push(
      '',
      '---',
      'Game version: ' + GV + ' (save v' + DV + ')',
      'Game: ' + g,
      'Screen: ' + innerWidth + '×' + innerHeight,
      'Browser: ' + navigator.userAgent.slice(0, 140),
    );
    if (JERR.length) L.push('Recent errors: ' + JERR.join(' | '));
  }
  return { title: '[' + t + '] ', body: L.join('\n') };
}
// Ouvre la page GitHub « Nouvelle issue » préremplie.
function fbGo() {
  const r = fbRepo(),
    x = fbText();
  if (!r) return;
  window.open(
    'https://github.com/' +
      r +
      '/issues/new?title=' +
      encodeURIComponent(x.title + (V.fbm || '').trim().slice(0, 60)) +
      '&body=' +
      encodeURIComponent(x.body),
    '_blank',
    'noopener',
  );
}
// Copie le rapport dans le presse-papiers.
function fbCopy() {
  const x = fbText(),
    t = x.title + '\n\n' + x.body,
    e = document.getElementById('fbs');
  const ok = () => {
      if (e) e.textContent = 'Report copied.';
    },
    ko = () => {
      if (e) e.textContent = 'Copy not possible: select the text manually.';
    };
  try {
    navigator.clipboard.writeText(t).then(ok, () => {
      const a = document.createElement('textarea');
      a.value = t;
      document.body.appendChild(a);
      a.select();
      try {
        document.execCommand('copy') ? ok() : ko();
      } catch (z) {
        ko();
      }
      a.remove();
    });
  } catch (z) {
    ko();
  }
}
// Fenêtre « Signaler un bug / une idée ».
function fbBox() {
  if (!V.fb) return '';
  const r = fbRepo();
  return `<div style="position:fixed;inset:0;background:#0008;z-index:75;display:flex;align-items:center;justify-content:center;padding:12px" onclick="V.fb=0;render()"><div class="card" style="max-width:460px;width:100%;max-height:90vh;overflow:auto" onclick="event.stopPropagation()"><b style="font-size:17px">💬 Report a bug / an idea</b>${hp('m_fb')}<div class="mu" style="margin:4px 0 8px">Thanks for taking part in the beta! Describe what you saw or what you would like.</div><div class="ctl"><label>Type <select onchange="V.fbt=this.value"><option ${V.fbt == 'Bug' || !V.fbt ? 'selected' : ''}>Bug</option><option ${V.fbt == 'Idea' ? 'selected' : ''}>Idea</option><option ${V.fbt == 'Other' ? 'selected' : ''}>Other</option></select></label></div><textarea rows="6" style="width:100%;box-sizing:border-box;margin:8px 0;padding:8px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit" placeholder="What happened? What were you doing just before?" oninput="V.fbm=this.value">${(V.fbm || '').replace(/</g, '&lt;')}</textarea><label class="mu" style="display:block;margin-bottom:8px"><input type="checkbox" ${V.fbi !== 0 ? 'checked' : ''} onchange="V.fbi=this.checked?1:0"> Attach technical info (game version, browser, current club and matchday)</label><div class="ctl">${r ? '<button class="p" onclick="fbGo()">Send to GitHub</button>' : ''}<button ${r ? '' : 'class="p"'} onclick="fbCopy()">Copy the report</button><button onclick="V.fb=0;render()">Close</button></div><div class="mu" id="fbs" style="margin-top:6px">${r ? 'GitHub opens a pre-filled issue (GitHub account required). Otherwise, copy the report and send it to the organiser.' : 'Copy the report then send it to the beta organiser.'}</div></div></div>`;
}

/* ===== Statistiques, classements & académie ===== */

// ======================================================================
// STATISTIQUES, CLASSEMENTS ET ACADÉMIE
// ======================================================================
// Accès aux statistiques enregistrées (par compétition : journal des matchs, saisons passées).
const stK = (c) => {
  c = c || S.ctx;
  S.stt = S.stt || {};
  return (S.stt[c] = S.stt[c] || { log: [], se: [], hs: [] });
};
// Accès aux statistiques d'un joueur (buts, passes, arrêts…).
const stP = (p) => (p.ss = p.ss || { a: 0, sv: 0, sh: 0, ot: 0, ga: 0, cs: 0, mm: 0 });
// Après un match : enregistre toutes les statistiques (buts, passes, tirs, possession, fautes).
function stPost(M) {
  try {
    if (M.ab || M.cup || !M.t || !M.lg) return;
    const T2 = M.t,
      pts = new Map(),
      pt = (p, k) => {
        const o = pts.get(p) || { g: 0, a: 0, sv: 0, cs: 0 };
        o[k]++;
        pts.set(p, o);
      },
      gkOf = (t) => {
        const i = t.lu.find((k) => t.sq[k] && t.sq[k].p == 'GK');
        return i != null ? t.sq[i] : null;
      };
    (M.se || []).forEach((e) => {
      const p = e.p,
        t = T2[e.s];
      if (!p || !t || !t.sq.includes(p)) return;
      const o = stP(p);
      o.sh++;
      if (e.k == 'w') return;
      o.ot++;
      if (e.k == 's') {
        if (e.g) {
          stP(e.g).sv++;
          pt(e.g, 'sv');
        }
        return;
      }
      pt(p, 'g');
      if (e.op && Math.random() < 0.78) {
        const sl = slots(t.form),
          w = t.lu.map((li, k) =>
            t.sq[li] === p ? 0 : sl[k] == 'MID' ? 3 : sl[k] == 'ATT' ? 2.2 : sl[k] == 'DEF' ? 0.7 : 0,
          ),
          tot = w.reduce((x, y) => x + y, 0);
        if (tot > 0) {
          let r = Math.random() * tot,
            k = 0;
          while ((r -= w[k]) > 0 && k < w.length - 1) k++;
          const ap = t.sq[t.lu[k]];
          if (ap) {
            stP(ap).a++;
            pt(ap, 'a');
          }
        }
      }
    });
    [0, 1].forEach((s) => {
      const g = gkOf(T2[s]);
      if (g) {
        const o = stP(g);
        o.ga += M.sc[1 - s];
        if (M.sc[1 - s] == 0) {
          o.cs++;
          pt(g, 'cs');
        }
      }
    });
    let best = null,
      bs = -1;
    pts.forEach((o, p) => {
      const si = T2.findIndex((t) => t.sq.includes(p)),
        w = si >= 0 && M.sc[si] > M.sc[1 - si] ? 1.5 : si >= 0 && M.sc[si] == M.sc[1 - si] ? 0.5 : 0,
        v = o.g * 3 + o.a * 2 + o.sv * 0.5 + o.cs * 1.5 + w + Math.random() * 0.3;
      if (v > bs) {
        bs = v;
        best = p;
      }
    });
    if (best) {
      const o = stP(best);
      o.mm++;
      if (S.ctx == 'C') o.mmc = (o.mmc || 0) + 1; // homme du match en Galactik Cup (pour le tirage des poules)
    }
    // Note de match de chaque titulaire (pour « Perfs récentes » de la fiche joueur).
    const RT = [[], []];
    T2.forEach((t, s) => {
      const w = M.sc[s] > M.sc[1 - s] ? 0.5 : M.sc[s] < M.sc[1 - s] ? -0.5 : 0;
      const xo = t == me() ? M.xo || [] : [],
        l0 = t == me() ? M.l0 : null,
        who = t.lu
          .map((li) => t.sq[li])
          .concat(xo.map((n) => t.sq.find((q) => q && q.n == n)))
          .filter((q, k, a) => q && a.indexOf(q) == k);
      who.forEach((p) => {
        const fl = xo.includes(p.n) && !t.lu.some((li) => t.sq[li] === p) ? 2 : l0 && !l0.includes(p.n) ? 1 : 0,
          o = pts.get(p) || { g: 0, a: 0, sv: 0, cs: 0 },
          v0 =
            6 + w + o.g + o.a * 0.6 + o.sv * 0.25 + (o.cs ? 0.6 : 0) + (p === best ? 0.7 : 0) + (Math.random() - 0.5) * 0.8 -
            (p.p == 'GK' || p.p == 'DEF' ? Math.max(0, M.sc[1 - s] - 1) * 0.2 : 0),
          v = fl ? 6 + (v0 - 6) * 0.8 : v0;
        (p.rp = p.rp || []).push(Math.round(Math.max(3, Math.min(10, v)) * 10) / 10);
        RT[s].push([p.n, p.p, p.rp[p.rp.length - 1], o.g, o.a, fl]);
        if (p.rp.length > 5) p.rp.shift();
      });
    });
    M.rt = RT;
    M.mmn = best ? best.n : null;
    [0, 1].forEach((s) => {
      const t = T2[s],
        ts = (t.ts = t.ts || { n: 0, sh: 0, ot: 0, ps: 0, po: 0, fa: 0 }),
        st = M.st,
        tp = st.poss[0] + st.poss[1] || 1;
      ts.n++;
      ts.sh += st.tir[s];
      ts.ot += st.cad[s];
      ts.ps += st.pas[s];
      ts.po += (100 * st.poss[s]) / tp;
      ts.fa += st.fau[s];
    });
    const i = T2.indexOf(me());
    if (i >= 0) {
      const K = stK(),
        st = M.st,
        tp = st.poss[0] + st.poss[1] || 1;
      K.log.push({
        s: S.season,
        d: S.md + 1,
        o: T2[1 - i].name,
        h: i == 0 ? 1 : 0,
        g: M.sc[i],
        c: M.sc[1 - i],
        cash: S.cash,
        rk: stdg(grpOf(me())).indexOf(me()) + 1,
        sh: st.tir[i],
        ot: st.cad[i],
        po: Math.round((100 * st.poss[i]) / tp),
        pa: st.pas[i],
      });
      if (K.log.length > 600) K.log.shift();
      // RAPPORT DE MATCH : détail conservé pour le calendrier (saison en cours).
      const ev = [];
      M.lg.forEach((l) => {
        const m = /^(\d+)’ (.*)$/.exec(String(l));
        if (!m) return;
        const x = m[2].replace(/<[^>]+>/g, '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').trim();
        const t = /GOAL/.test(x) ? 'g' : /5-minute sin bin/.test(x) ? 'r' : /^Penalty for|Penalty saved|misses his penalty/.test(x) ? 'p' : /[✨🌀]/u.test(m[2]) ? 'f' : 0;
        if (t) ev.push([+m[1], t, x]);
      });
      S.mrp = S.mrp || {};
      S.mrp[S.md] = {
        n: [T2[0].name, T2[1].name],
        em: [T2[0].em, T2[1].em],
        sc: M.sc.slice(),
        me: i,
        day: S.day,
        st: { tir: st.tir.slice(), cad: st.cad.slice(), po: [Math.round((100 * st.poss[0]) / tp), 100 - Math.round((100 * st.poss[0]) / tp)], pas: st.pas.slice(), fau: st.fau.slice() },
        ev,
        rt: RT,
        mm: best ? best.n : '',
      };
    }
  } catch (e) {}
}
// Fin de saison : archive les statistiques de la saison dans l'historique.
function stRoll() {
  // Classement des hommes du match de la Galactik Cup (pour le tirage des poules de la saison suivante).
  try {
    const W = cupW();
    if (W) {
      const ps = [];
      W.teams.forEach((t) => (t.sq || []).filter(Boolean).forEach((p) => p.ss && p.ss.mmc > 0 && ps.push([p, t])));
      S.cupMM = ps
        .sort(([a], [b]) => b.ss.mmc - a.ss.mmc || (b.g || 0) + (b.ss.a || 0) - ((a.g || 0) + (a.ss.a || 0)))
        .slice(0, 10)
        .map(([p, t]) => ({ n: p.n, tm: t.name, mm: p.ss.mmc, s: S.season }));
    }
  } catch (e) {}
  try {
    const DN = new Set(); // un joueur présent en club et en sélection n'est archivé qu'une fois
    const roll = (teams, K, mine, cx, X) => {
      const ps = [];
      teams.forEach((t) => (t.sq || []).filter(Boolean).forEach((p) => ps.push([p, t])));
      const top = (f) => {
        let b = null,
          v = 0;
        ps.forEach(([p, t]) => {
          const x = f(p);
          if (x > v) {
            v = x;
            b = [p.n, t.name, x];
          }
        });
        return b;
      };
      K.hs.push({
        s: S.season,
        g: top((p) => p.g || 0),
        a: top((p) => (p.ss || {}).a || 0),
        sv: top((p) => (p.p == 'GK' ? (p.ss || {}).sv || 0 : 0)),
      });
      if (K.hs.length > 40) K.hs.shift();
      if (mine) {
        const t = mine;
        K.se.push({
          s: S.season,
          rk:
            stdg(
              t.g != null && S.ctx == 'C' && teams === S.teams
                ? teams.filter((x) => x.g === t.g)
                : cx == 'L'
                  ? teams.filter((x) => !x.nat && dvOf(x) == dvOf(t)) // classement dans sa division
                  : teams,
            ).indexOf(t) + 1,
          pts: t.pts,
          w: t.w,
          d: t.d,
          l: t.l,
          gf: t.gf,
          ga: t.ga,
          cash: S.cash,
        });
      }
      try {
        rwSeason(teams, K, mine, cx, X);
      } catch (e) {}
      ps.forEach(([p]) => {
        if (DN.has(p)) return;
        DN.add(p);
        if (p.ss || p.g) {
          const c = (p.cr = p.cr || { g: 0, a: 0, sv: 0, sh: 0, ot: 0, ga: 0, cs: 0, mm: 0 }),
            o = p.ss || {};
          c.g += p.g || 0;
          ['a', 'sv', 'sh', 'ot', 'ga', 'cs', 'mm'].forEach((k) => (c[k] += o[k] || 0));
          p.ss = null;
        }
      });
      teams.forEach((t) => {
        t.ts = null;
      });
    };
    roll(S.teams, stK(), me(), S.ctx, S);
    if (S.alt && S.alt.teams && S.mode == 'D')
      roll(S.alt.teams, stK(S.ctx == 'C' ? 'L' : 'C'), S.alt.teams[S.alt.t], S.ctx == 'C' ? 'L' : 'C', S.alt);
  } catch (e) {}
}
// Catégories des classements (buteurs, passeurs, buts + passes, arrêts, clean sheets).
const RKC = [
  ['g', '⚽ Scorers'],
  ['a', '🎯 Assisters'],
  ['ga', '🔥 Goals + assists'],
  ['sv', '🧤 Saves'],
  ['cs', '🛡 Clean sheets'],
  ['mm', '⭐ Players of the match'],
  ['tm', '📊 Teams'],
];
// Valeur d'un joueur pour une catégorie de classement.
const rkV = (p, k) => {
  const o = p.ss || {};
  return k == 'g' ? p.g || 0 : k == 'ga' ? (p.g || 0) + (o.a || 0) : k == 'ex' ? (o.ex || 0) + (o.yc || 0) + (o.rc || 0) : o[k] || 0;
};
// ===== ÉQUIPE : sous-onglets (effectif, rapports, stats, composition) =====
const EQT = [
  ['liste', 'Squad'],
  ['rap', 'Reports'],
  ['stt', 'Stats'],
  ['plan', 'Planner'],
  ['ves', 'Dressing room'],
  ['perso', 'Customisation'],
];
const EQPC = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' },
  EQPO = { GK: 0, DEF: 1, MID: 2, ATT: 3 };
// Barre des sous-onglets.
const eqSub = () =>
  `<div class="eqnav" role="tablist">${EQT.map(([k, l]) => `<button role="tab" class="${(V.eq || 'liste') == k ? 'on' : ''}" onclick="V.eq='${k}';render()">${l}</button>`).join('')}</div>`;
// Pastille de note (couleur selon le niveau).
const nbg = (v) => `<span class="nbg ${v >= 75 ? 'g1' : v >= 62 ? 'g2' : v >= 50 ? 'g3' : 'g4'}">${v}</span>`;
const eqPos = (p) => `<b class="eqp" style="color:${EQPC[p.p] || '#888'}">${p.p}</b>`;
const eqAvg = (a) => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : 0);
const eqMo = (p) => p.mo ?? 60;
// Infos d'un joueur : blessure, suspension, prêt…
function eqInf(p) {
  const t = [];
  if (p.inj) t.push(`<span class="eqtg bad">Injured ${p.inj}</span>`);
  if (p.sus) t.push(`<span class="eqtg bad">Susp. ${p.sus}</span>`);
  if (p.ln) t.push(`<span class="eqtg">Loan ${p.ln.left}</span>`);
  if (p.nz) t.push(`<span class="eqtg warn">Nausea</span>`);
  if (p.rc) t.push(`<span class="eqtg" title="Retraining in progress">→ ${p.rc.to}</span>`);
  return t.join('') || '<span class="mu">—</span>';
}
// Colonnes des trois vues du tableau.
function eqCols(v, t) {
  const st = (p) => p.ss || {},
    bar = (x) => gg(x, { size: 42, fs: 34, c: '#2fd0c5', tt: 'Condition: ' + x + ' %' }),
    mo = (p) => {
      const m = eqMo(p);
      return gg(m, { size: 42, fs: 34, tt: 'Morale at ' + m + ' %' });
    };
  if (v == 'att')
    return [
      ['p', 'Pos', (p) => EQPO[p.p], (p) => eqPos(p)],
      ['n', 'Player', (p) => p.n, (p) => `<span class="eqn">${p.n}</span>`],
      ['o', 'Rating', (p) => p.o, (p) => nbg(p.o)],
      ...AT.map((a, k) => [
        'a' + k,
        a.slice(0, 4) + '.',
        (p) => attrs(p)[k],
        (p) => `<span class="eqa a${Math.min(4, Math.floor(attrs(p)[k] / 5))}">${attrs(p)[k]}</span>`,
        (p) => (p.p == 'GK' && k == 1 ? 'Reflexes' : a),
      ]),
    ];
  if (v == 'sai')
    return [
      ['p', 'Pos', (p) => EQPO[p.p], (p) => eqPos(p)],
      ['n', 'Player', (p) => p.n, (p) => `<span class="eqn">${p.n}</span>`],
      ['o', 'Rating', (p) => p.o, (p) => nbg(p.o)],
      ['mp', 'Matches', (p) => p.mp || 0, (p) => p.mp || 0],
      ['g', 'Goals', (p) => p.g || 0, (p) => p.g || 0],
      ['a', 'Assists', (p) => st(p).a || 0, (p) => st(p).a || 0],
      ['sv', 'Saves', (p) => st(p).sv || 0, (p) => (p.p == 'GK' ? st(p).sv || 0 : '—')],
      ['mm', 'Player of the match', (p) => st(p).mm || 0, (p) => st(p).mm || 0],
      ['ex', 'Sin bins', (p) => (st(p).ex || 0) + (st(p).yc || 0) + (st(p).rc || 0), (p) => (st(p).ex || 0) + (st(p).yc || 0) + (st(p).rc || 0)],
    ];
  return [
    ['p', 'Pos', (p) => EQPO[p.p], (p) => eqPos(p)],
    ['num', 'N°', (p) => pnum(t, p), (p) => pnum(t, p)],
    ['n', 'Player', (p) => p.n, (p) => `<span class="eqn">${p.c ? '★ ' : ''}${p.n}</span>`],
    ['o', 'Rating', (p) => p.o, (p) => nbg(p.o)],
    ['pt', 'Potential', (p) => (p.pt && p.age <= PTA ? p.pt : 0), (p) => (p.pt && p.age <= PTA ? nbg(p.pt) : '<span class="mu">—</span>')],
    ['inf', 'Info', (p) => (p.inj || 0) + (p.sus || 0), (p) => eqInf(p)],
    ['age', 'Age', (p) => p.age, (p) => p.age],
    ['val', 'Value', (p) => price(p), (p) => money(price(p))],
    ['e', 'Condition', (p) => p.e ?? 100, (p) => bar(p.e ?? 100)],
    ['xp', 'Exp.', (p) => (p.o >= ptCap(p) ? 100 : p.xp || 0), (p) => xpB(p) || '<span class="mu">—</span>'],
    ['mo', 'Morale', (p) => eqMo(p), (p) => mo(p)],
    ['f', 'Flux', (p) => p.f || 0, (p) => (fluK(p) == 'none' ? '<span class="mu" title="No Flux">—</span>' : `<span class="eqfg">${gg(p.f || 0, { size: 42, fs: 34, c: p.nz ? '#ff8a2b' : '#b78bff', tt: p.nz ? 'Flux nausea: ' + (p.f || 0) + ' %' : 'Flux: ' + (p.f || 0) + ' %' })}${p.nz ? '<i title="Nausea">🤢</i>' : ''}</span>`)],
  ];
}
// Sous-onglet « Équipe » : tableau de l'effectif + panneau d'informations.
function eqList(t) {
  t.sq.forEach(ensure);
  const v = V.eqv || 'gen',
    f = V.eqf || 'all',
    lu = new Set(t.lu),
    cols = eqCols(v, t),
    s = V.eqs && cols.some((c) => c[0] == V.eqs.k) ? V.eqs : { k: 'o', d: -1 },
    col = cols.find((c) => c[0] == s.k) || cols[0];
  let L = t.sq.map((p, i) => [p, i]);
  if (f == 'st') L = L.filter(([, i]) => lu.has(i));
  if (f == 'bn') L = L.filter(([p, i]) => !lu.has(i) && !p.rv);
  if (f == 'rv') L = L.filter(([p]) => p.rv);
  const LT = new Map();
  if (f == 'ln') {
    // Joueurs empruntés (dans notre effectif) + joueurs que nous avons prêtés (ils sont dans l'effectif d'un autre club).
    L = L.filter(([p]) => p.ln);
    S.teams.forEach((x, ti) => {
      if (x === t) return;
      x.sq.forEach((p) => {
        if (p.ln && p.ln.own == S.t) {
          ensure(p);
          LT.set(p, x.name);
          L.push([p, 'T' + ti + '|' + p.n]);
        }
      });
    });
  }
  L.sort((a, b) => {
    const x = col[2](a[0]),
      y = col[2](b[0]);
    return (typeof x == 'string' ? x.localeCompare(y) : x - y) * s.d || b[0].o - a[0].o;
  });
  const th = cols
      .map(
        (c) =>
          `<th class="${s.k == c[0] ? 'on' : ''}" ${c[4] ? `title="${c[4](t.sq[0])}"` : ''} onclick="V.eqs={k:'${c[0]}',d:${s.k == c[0] ? -s.d : c[0] == 'n' || c[0] == 'p' ? 1 : -1}};render()">${c[1]}${s.k == c[0] ? (s.d > 0 ? ' ▴' : ' ▾') : ''}</th>`,
      )
      .join(''),
    rows = L.map(
      ([p, i]) =>
        `<tr data-fk="pl:${String(p.n).replace(/"/g, '&quot;')}" class="${lu.has(i) ? 'st' : p.rv ? 'rvr' : ''}" ${typeof i == 'string' ? `data-k="${i.replace(/"/g, '&quot;')}" onclick="prof('lt',this.dataset.k)"` : `onclick="prof('sq',${i})"`} title="Open the profile">${cols.map((c) => `<td class="c-${c[0]}">${c[3](p)}${c[0] == 'n' && LT.has(p) ? ` <span class="mu">(loaned to ${LT.get(p)} · remaining ${p.ln.left})</span>` : ''}</td>`).join('')}</tr>`,
    ).join(''),
    tabs = [
      ['all', 'Squad'],
      ['st', 'Starters'],
      ['bn', 'Substitutes'],
      ['rv', 'Reserves'],
      ['ln', 'On loan'],
    ]
      .map(([k, l]) => `<button class="${f == k ? 'on' : ''}" onclick="V.eqf='${k}';render()">${l}</button>`)
      .join(''),
    vues = [
      ['gen', 'General'],
      ['att', 'Attributes'],
      ['sai', 'Season'],
    ]
      .map(([k, l]) => `<option value="${k}" ${v == k ? 'selected' : ''}>${l}</option>`)
      .join('');
  return `<div class="eqw"><div class="card eqc"><div class="eqtop"><div class="eqseg">${tabs}</div><b>${L.length} player${L.length > 1 ? 's' : ''}</b>${hp('eqt')}<label class="eqvw">View <select onchange="V.eqv=this.value;V.eqs=null;render()">${vues}</select></label></div><div class="eqsc"><table class="eqt"><thead><tr>${th}</tr></thead><tbody>${rows || `<tr><td colspan="${cols.length}" class="mu" style="text-align:center;padding:18px">No players in this list.</td></tr>`}</tbody></table></div></div>${eqSide(t)}</div>`;
}
// Panneau « Informations sur l'équipe ».
function eqSide(t) {
  const S0 = t.sq,
    top = (f) => {
      let b = null,
        v = 0;
      S0.forEach((p) => {
        const x = f(p);
        if (x > v) {
          v = x;
          b = p;
        }
      });
      return b ? `<span class="eqn">${b.n}</span><b>${v}</b>` : `<span class="mu">—</span><b>0</b>`;
    },
    sm = (f) => S0.reduce((s, p) => s + f(p), 0),
    cell = (l, v) => `<div class="eqk"><span>${l}</span><b>${v}</b></div>`,
    cnt = (p) => S0.filter((x) => x.p == p).length,
    ss = (p) => p.ss || {};
  return `<div class="card eqs"><b>Team information</b>${hp('eqi')}
<div class="eqsec"><h4>Overview</h4><div class="eqk4">${cell('Average rating', nbg(eqAvg(S0.map((p) => p.o))))}${cell('Starting line-up', nbg(eqAvg(t.lu.map((i) => (S0[i] || {}).o || 0))))}${cell('Average age', eqAvg(S0.map((p) => p.age || 0)))}${cell('Value', sm(price) + ' cr.')}</div></div>
<div class="eqsec"><h4>Team status</h4><div class="eqk4">${cell('Injured', S0.filter((p) => p.inj).length)}${cell('Suspended', S0.filter((p) => p.sus).length)}${cell('Low condition', S0.filter((p) => (p.e ?? 100) < 40).length)}${cell('Low morale', S0.filter((p) => eqMo(p) < 40).length)}</div></div>
<div class="eqsec"><h4>Positional depth</h4><div class="eqk4">${['GK', 'DEF', 'MID', 'ATT'].map((p) => `<div class="eqk"><span style="color:${EQPC[p]}">${p}</span><b>${cnt(p)}</b></div>`).join('')}</div></div>
<div class="eqsec"><h4>Stats</h4><div class="eqst"><div><span>Goals</span>${top((p) => p.g || 0)}</div><div><span>Assists</span>${top((p) => ss(p).a || 0)}</div><div><span>Player of the match</span>${top((p) => ss(p).mm || 0)}</div><div><span>Sin bins</span><span class="mu"></span><b>${sm((p) => (ss(p).ex || 0) + (ss(p).yc || 0) + (ss(p).rc || 0))}</b></div></div></div></div>`;
}
// ===== PRÉRÉGLAGES : jusqu'à 5 compositions enregistrées (formation, titulaires, consignes) =====
const PRK = ['form', 'lu', 'm', 'pr', 'sty', 'ti', 'fo'],
  PRN = 5;
// Enregistre la composition actuelle dans l'emplacement i.
function preSave(i) {
  const t = me(),
    o = {};
  t.pre = t.pre || [];
  PRK.forEach((k) => {
    if (t[k] !== undefined) o[k] = JSON.parse(JSON.stringify(t[k]));
  });
  // On retient aussi les NOMS des titulaires : les numéros changent dès que l'effectif bouge (transfert, prêt, réserve).
  o.ln = (t.lu || []).map((ix) => (t.sq[ix] ? t.sq[ix].n : null));
  t.pre[i] = { n: (t.pre[i] && t.pre[i].n) || 'Preset ' + (i + 1), s: o };
  save();
  render();
}
// Charge le préréglage i (impossible une fois le match commencé).
function preLoad(i) {
  const t = me(),
    r = t.pre && t.pre[i];
  if (!r || (V.m && V.m.min > 0 && !V.m.done)) return;
  PRK.forEach((k) => {
    if (r.s[k] !== undefined) t[k] = JSON.parse(JSON.stringify(r.s[k]));
    else if (k == 'ti' || k == 'fo') delete t[k];
  });
  if (!FORM[t.form]) t.form = '2-3-1';
  if (t.fs && !FORM[t.fs]) delete t.fs;
  const n = slots(t.form).length;
  // Retrouve les titulaires par leur nom (et non par leur ancien numéro, qui a pu changer).
  let miss = false;
  if (Array.isArray(r.s.ln) && r.s.ln.length == n) {
    const ix = r.s.ln.map((nm) => t.sq.findIndex((p) => p.n === nm && !p.rv));
    if (ix.some((x) => x < 0)) miss = true;
    else t.lu = ix;
  } else if (t.lu && t.lu.length == n) {
    // Ancien préréglage sans noms : s'il ne place pas un gardien au but, ses numéros ne sont plus fiables.
    const g = t.sq[t.lu[0]];
    if (!g || g.p != 'GK') miss = true;
  }
  if (miss || !t.lu || t.lu.length != n || new Set(t.lu).size != n || t.lu.some((ix) => !t.sq[ix] || t.sq[ix].rv || t.sq[ix].inj || t.sq[ix].sus)) {
    autoLU(t);
    swMsg('Some players in the preset are unavailable: line-up completed automatically.');
    // Hors de l'onglet Tactique (Planificateur…), le message est aussi montré en notification.
    if (V.tab != 'tac') ntf({ i: 'clip', l: 'Preset loaded', t: 'Line-up completed automatically', s: 'Some players from the preset are unavailable.', d: 4200 });
  }
  const h = swH();
  h.u.length = 0;
  h.r.length = 0;
  V.sel = null;
  save();
  render();
}
// Efface le préréglage i.
function preDel(i) {
  const t = me();
  if (t.pre) t.pre[i] = null;
  save();
  render();
}
// Renomme le préréglage i.
function preName(i, v) {
  const t = me();
  if (t.pre && t.pre[i]) {
    t.pre[i].n = String(v).trim().slice(0, 24) || 'Preset ' + (i + 1);
    save();
  }
}
// Vrai si la composition actuelle correspond au préréglage r.
const preOn = (t, r) => !!r && r.s.form == t.form && JSON.stringify(r.s.lu) == JSON.stringify(t.lu);
// Encadré « Préréglages » du Planificateur.
function prePanel(t) {
  const L = t.pre || [],
    rows = Array.from({ length: PRN }, (_, i) => {
      const r = L[i];
      return `<div class="prr ${preOn(t, r) ? 'on' : ''}"><span class="prn">${i + 1}</span>${r ? `<input value="${r.n.replace(/"/g, '&quot;')}" maxlength="24" onchange="preName(${i},this.value)" aria-label="Preset name"><span class="mu">${r.s.form}</span><button onclick="preLoad(${i})">Load</button><button onclick="preSave(${i})" title="Replace with the current line-up">Update</button><button onclick="preDel(${i})" aria-label="Delete">✕</button>` : `<span class="mu" style="flex:1">Empty slot</span><button class="p" onclick="preSave(${i})">Save the current line-up</button>`}</div>`;
    }).join('');
  return `<div class="card plc"><b>Presets</b>${hp('pre')}<div class="mu" style="margin:4px 0 8px">Save up to ${PRN} line-ups (formation, starters, mentality and instructions), then choose one before kick-off.</div>${rows}</div>`;
}
// Sélecteur de préréglage affiché avant le coup d'envoi.
function preBar(t) {
  const L = (t.pre || []).map((r, i) => [r, i]).filter(([r]) => r);
  return `<div class="card prb"><b>Line-up preset</b>${hp('pre')}<div class="ctl" style="margin-top:6px">${L.length ? L.map(([r, i]) => `<button class="${preOn(t, r) ? 'p' : ''}" onclick="preLoad(${i})">${r.n} <span class="mu">${r.s.form}</span></button>`).join('') : '<span class="mu">No preset saved: create some in Squad › Planner.</span>'}</div></div>`;
}
// Grande carte rectangulaire d'un joueur (portrait à gauche, infos à droite).
function eqWide(p, i, t) {
  const u = phUrl(p),
    col = EQPC[p.p] || '#888';
  return `<div class="pc pcw ${p.pr ? 'prs' : p.c ? 'chr' : ''}" style="border-top:4px solid ${col}" onclick="prof('sq',${i})"><span class="pci" role="button" aria-label="View profile" title="View the player's profile" onclick="event.stopPropagation();prof('sq',${i})">i</span><div class="pcwp" style="${u ? `background-position:center 20%;background-image:linear-gradient(90deg,transparent 60%,var(--card)),url('${u}')` : ''}">${u ? '' : '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="24" r="12" fill="currentColor"/><path d="M8 62c2-18 12-26 24-26s22 8 24 26z" fill="currentColor"/></svg>'}</div><div class="pcwi"><b class="pcwn">${p.n}</b><span class="mu">${t.name}</span><div class="pcwk"><div><span>Age</span><b>${p.age}</b></div><div><span>Rating</span>${nbg(p.o)}</div><div><span>Pos</span>${eqPos(p)}</div></div></div></div>`;
}
// Mini schéma d'une formation (points).
function eqMini(f) {
  let d = '';
  FORM[f].forEach((n, r) => {
    for (let j = 0; j < n; j++) d += `<circle cx="${(((j + 1) * 60) / (n + 1)).toFixed(1)}" cy="${50 - r * 13}" r="3.4"/>`;
  });
  return `<svg viewBox="0 0 60 56" aria-hidden="true">${d}</svg>`;
}
// Sous-onglet « Planificateur » : terrain, formations, profondeur par poste.
function eqPlan(t) {
  t.sq.forEach(ensure);
  const s = slots(t.form),
    g = V.plg || 'GK',
    lu = new Set(t.lu),
    GR = [
      ['GK', 'Goalkeepers'],
      ['DEF', 'Defenders'],
      ['MID', 'Midfielders'],
      ['ATT', 'Forwards'],
    ],
    L = t.sq
      .map((p, i) => [p, i])
      .filter(([p]) => p.p == g)
      .sort((a, b) => lu.has(b[1]) - lu.has(a[1]) || b[0].o - a[0].o),
    cu = canUndo(),
    cr = canRedo(),
    tabs = GR.map(
      ([k, l]) =>
        `<button class="${g == k ? 'on' : ''}" style="--gc:${EQPC[k]}" onclick="V.plg='${k}';render()">${l} <b>${t.sq.filter((p) => p.p == k).length}</b></button>`,
    ).join(''),
    rows = L.map(([p, i]) =>
      p.rv ? pc(p, 'rvx ' + (V.rsel === i ? 'sel ' : ''), `rvPick(${i})`) : dgi(pc(p, clsOf(i), `pick(${i})`, pcx(p, -1, 0, false)), i),
    ).join(''),
    forms = Object.keys(FORM)
      .map(
        (f) =>
          `<button class="plf ${t.form == f ? 'on' : ''}" onclick="me().form='${f}';autoLU(me());capSync(me());save();render()">${eqMini(f)}<span>${f}</span></button>`,
      )
      .join('');
  return `<div class="plw"><div class="card plc"><div class="eqtop"><b>Pitch</b>${hp('plt')}<span class="mu">Team rating</span> <b>${nf1(teamNote(t))}</b><span class="eqvw"><label>Mentalité <select onchange="me().m=+this.value;me().sty=0;save();render()">${MENT.map((m, i) => `<option value="${i}" ${i == t.m ? 'selected' : ''}>${m}</option>`).join('')}</select></label></span></div>${tacPitch(t, s)}<div class="eqtop" style="margin-top:10px"><button onclick="autoLU(me());capSync(me());render()">Auto line-up</button><button ${cu ? '' : 'disabled'} onclick="undoSw()">Undo</button><button ${cr ? '' : 'disabled'} onclick="redoSw()">Redo</button></div><div class="plfs">${forms}</div></div>
<div class="plm"><div class="card plc"><div class="eqseg plg">${tabs}</div><div class="plh"><span>${L.length} player${L.length > 1 ? 's' : ''}</span>${vwBtn()}<span>Rating ${nbg(eqAvg(L.map(([p]) => p.o)))}</span><span>Age ${eqAvg(L.map(([p]) => p.age))}</span></div><div class="pg${V.vw == 'l' ? ' l' : ''} plpg">${rows || '<div class="mu" style="padding:18px;text-align:center">No players in this position.</div>'}</div><div class="plf0"><span class="mu">Tap a player then a player on the pitch to swap them, or drag and drop. A red background on the pitch marks a player out of position.</span></div></div>${prePanel(t)}</div>${eqSide(t)}</div>`;
}
// Sous-onglet « Personnalisation » : maillots du club.
function eqPerso(t) {
  const k = kitOf(t);
  return `<div class="persw">${kitCard()}<div class="card"><b>All kits</b>${hp('kit')}<div class="kitp" style="flex-wrap:wrap;gap:12px;margin-top:10px">${t.sq.map((p) => `<div class="kitj" title="${p.n}">${jersey(k, pnum(t, p), p.n, 84)}</div>`).join('')}</div></div></div>`;
}
// Sous-onglet « Rapports ».
function eqRap(t) {
  const S0 = t.sq;
  S0.forEach(ensure);
  const idx = (p) => S0.indexOf(p),
    rw = (p, r) => `<div class="eqr" onclick="prof('sq',${idx(p)})">${eqPos(p)}<span class="eqn">${p.n}</span>${r}</div>`,
    best = [...S0].sort((a, b) => b.o - a.o).slice(0, 3),
    avgA = eqAvg(S0.map((p) => p.age)),
    tr = tRate(t),
    others = S.teams.map(tRate).filter((x) => x != null),
    rk = others.filter((x) => x > tr).length + 1,
    fo = [],
    fa = [],
    cnt = (p) => S0.filter((x) => x.p == p).length,
    mx = (p) => Math.max(0, ...S0.filter((x) => x.p == p).map((x) => x.o));
  if (rk <= 3) fo.push('The team is among the best in the league.');
  if (rk >= others.length - 2) fa.push('The team is among the weakest in the league.');
  if (avgA <= 24) fo.push('The team combines youth and potential.');
  if (avgA >= 29) fa.push('The squad is ageing.');
  [
    ['GK', 'Goalkeeper', 2, 'goalkeeper'],
    ['DEF', 'Defence', 4, 'defence'],
    ['MID', 'Midfielder', 4, 'midfielder'],
    ['ATT', 'Attack', 2, 'attack'],
  ].forEach(([p, , n, l]) => {
    if (cnt(p) < n) fa.push(`Lack of depth in ${l}.`);
    else if (cnt(p) >= n + 2) fo.push(`Plenty of options in ${l}.`);
    if (mx(p) >= 78) fo.push(`An elite player in ${l}.`);
    if (cnt(p) && mx(p) < 55) fa.push(`The level in ${l} is weak.`);
  });
  if (S0.filter((p) => p.inj).length >= 3) fa.push('Several players are injured.');
  if (S0.filter((p) => eqMo(p) < 40).length >= 3) fa.push('Several players have low morale.');
  const li = (a, c) => a.map((x) => `<div class="eqf ${c}"><i></i>${x}</div>`).join('') || '<div class="mu">Nothing to report.</div>';
  const inj = S0.filter((p) => p.inj),
    sus = S0.filter((p) => p.sus),
    mor = S0.filter((p) => eqMo(p) < 45),
    ctr = [...S0].sort((a, b) => a.ct - b.ct).slice(0, 8),
    dev = S0.filter((p) => p.pt && p.age <= PTA)
      .sort((a, b) => b.pt - b.o - (a.pt - a.o))
      .slice(0, 8),
    yg = S0.filter((p) => p.age <= 21)
      .sort((a, b) => (b.pt || b.o) - (a.pt || a.o))
      .slice(0, 8),
    empty = '<div class="mu" style="padding:14px 0;text-align:center">No data</div>';
  return `<div class="eqw1"><div class="card eqh">${[
    ['Average rating', nbg(eqAvg(S0.map((p) => p.o)))],
    ['Squad size', S0.length],
    ['Average age', avgA],
    ['Average value', money(eqAvg(S0.map(price)))],
    ['Total value', money(S0.reduce((s, p) => s + price(p), 0))],
  ]
    .map(([l, v]) => `<div class="eqk"><span>${l}</span><b>${v}</b></div>`)
    .join('')}</div>
<div class="eq3">${best.map((p) => eqWide(p, idx(p), t)).join('')}</div>
<div class="eqg">
<div class="card"><b>Team analysis</b>${hp('eqr')}<h4 class="eqok">Strengths</h4>${li(fo, 'ok')}<h4 class="eqko">Weaknesses</h4>${li(fa, 'ko')}</div>
<div class="card"><b>Injuries</b>${inj.map((p) => rw(p, `<span class="eqtg bad">${p.inj} match${p.inj > 1 ? 's' : ''}</span>`)).join('') || empty}</div>
<div class="card"><b>Suspensions</b>${sus.map((p) => rw(p, `<span class="eqtg bad">${p.sus} match${p.sus > 1 ? 's' : ''}</span>`)).join('') || empty}</div>
<div class="card"><b>Morale problems</b>${mor.map((p) => rw(p, `<span class="eqm lo">${eqMo(p)}</span>`)).join('') || empty}</div>
<div class="card"><b>Contracts</b>${ctr.map((p) => rw(p, `<span class="eqtg ${p.ct <= 1 ? 'warn' : ''}">${p.ct} year${p.ct > 1 ? 's' : ''}</span>`)).join('')}</div>
<div class="card"><b>Development</b>${dev.map((p) => rw(p, `${nbg(p.o)}${gg(Math.round((p.o / Math.max(p.pt, 1)) * 100), { size: 44, fs: 34, c: '#b78bff', tt: 'Share of potential reached' })}${nbg(p.pt)}`)).join('') || empty}</div>
<div class="card"><b>Young talents</b>${yg.map((p) => rw(p, `<span class="mu">${p.age} yrs</span>${nbg(p.o)}${p.pt ? nbg(p.pt) : ''}`)).join('') || empty}</div>
</div></div>`;
}
// Sous-onglet « Stats ».
const EQS = [
  ['g', 'Goals'],
  ['a', 'Assists'],
  ['ga', 'Goals + assists'],
  ['sv', 'Saves'],
  ['cs', 'Clean sheets'],
  ['mm', 'Players of the match'],
  ['ex', 'Sin bins'],
  ['mp', 'Matches played'],
];
function eqStt(t) {
  const k = V.eqk || 'g',
    val = (p) => (k == 'mp' ? p.mp || 0 : rkV(p, k)),
    L = t.sq
      .map((p, i) => [p, i])
      .filter(([p]) => (k == 'sv' || k == 'cs' ? p.p == 'GK' || val(p) : true))
      .sort((a, b) => val(b[0]) - val(a[0]) || b[0].o - a[0].o),
    o = EQS.map(([c, l]) => `<option value="${c}" ${k == c ? 'selected' : ''}>${l}</option>`).join('');
  return `<div class="eqw"><div class="card eqc"><div class="eqtop"><b>Season statistics</b>${hp('eqs')}<label class="eqvw">Statistic <select onchange="V.eqk=this.value;render()">${o}</select></label></div><div class="eqsc"><table class="eqt"><thead><tr><th>#</th><th>Player name</th><th>Pos</th><th>Matches</th><th>Total</th></tr></thead><tbody>${L.map(([p, i], r) => `<tr onclick="prof('sq',${i})"><td>${r + 1}</td><td><span class="eqn">${p.n}</span></td><td>${eqPos(p)}</td><td>${p.mp || 0}</td><td><b>${val(p)}</b></td></tr>`).join('')}</tbody></table></div></div>${eqSide(t)}</div>`;
}
// Affiche les classements de l'onglet Championnat.
function rankView() {
  const k = V.rk || 'g',
    tabs = `<div class="ctl wide" style="margin:12px 0 6px;flex-wrap:wrap"><b>Rankings</b>${hp('rk')}${RKC.map(([c, l]) => `<button class="${k == c ? 'p' : ''}" onclick="V.rk='${c}';render()">${l}</button>`).join('')}</div>`;
  if (k == 'tm') {
    const o = S.teams
        .map((t) => [t, t.ts || { n: 0, sh: 0, ot: 0, ps: 0, po: 0, fa: 0 }])
        .sort((a, b) => b[0].gf - a[0].gf || a[0].ga - b[0].ga),
      n = (x) => x.n || 1;
    return (
      tabs +
      `<div class="card wide" style="overflow:auto"><table class="rkt"><tr><th>#</th><th style="text-align:left">Team</th><th>GF</th><th>GA</th><th>Shots/m</th><th>Acc.</th><th>Poss.</th></tr>` +
      o
        .map(
          ([t, x], i) =>
            `<tr class="${t == me() ? 'me' : ''}"><td>${i + 1}</td><td style="text-align:left">${t.em} ${t.name}</td><td>${t.gf}</td><td>${t.ga}</td><td>${x.n ? (x.sh / n(x)).toFixed(1) : '–'}</td><td>${x.sh ? Math.round((100 * x.ot) / x.sh) + '%' : '–'}</td><td>${x.n ? Math.round(x.po / n(x)) + '%' : '–'}</td></tr>`,
        )
        .join('') +
      `</table></div>`
    );
  }
  const pool = [];
  S.teams.forEach((t) =>
    (t.sq || []).filter(Boolean).forEach((p) => {
      if ((k == 'sv' || k == 'cs') && p.p != 'GK') return;
      const v = rkV(p, k);
      if (v > 0) pool.push([p, t, v]);
    }),
  );
  pool.sort((a, b) => b[2] - a[2] || a[0].n.localeCompare(b[0].n));
  const md = ['#f2c230', '#c3c9d6', '#d08a4e'].map(
    (c, i) =>
      `<span style="display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:${c};color:#14182b;font-weight:800;font-size:12px">${i + 1}</span>`,
  );
  return (
    tabs +
    `<div class="card wide" style="overflow:auto">` +
    (pool.length
      ? `<table class="rkt">` +
        pool
          .slice(0, 10)
          .map(
            ([p, t, v], i) =>
              `<tr class="${t == me() ? 'me' : ''}"><td>${md[i] || i + 1}</td><td style="text-align:left"><b>${p.n}</b> <span class="mu">${p.p}</span></td><td style="text-align:left">${t.em} ${t.name}</td><td><b>${v}</b></td></tr>`,
          )
          .join('') +
        `</table>`
      : '<div class="mu">No data yet: play a few matches.</div>') +
    `</div>`
  );
}
// Dessine une petite courbe (graphique) à partir d'une liste de valeurs.
const stSp = (v, o = {}) => {
  const w = 300,
    h = o.h || 64;
  if (v.length < 2) return '<div class="mu">Not enough data yet.</div>';
  let mn = o.min != null ? o.min : Math.min(...v),
    mx = o.max != null ? o.max : Math.max(...v);
  if (mx == mn) {
    mx += 1;
    mn -= 1;
  }
  const pts = v
    .map(
      (y, i) =>
        `${((i * w) / (v.length - 1)).toFixed(1)},${(o.inv ? 5 + ((y - mn) / (mx - mn)) * (h - 10) : h - 5 - ((y - mn) / (mx - mn)) * (h - 10)).toFixed(1)}`,
    )
    .join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%"><polyline fill="none" stroke="${o.c || 'var(--ac)'}" stroke-width="2" points="${pts}"/></svg><div class="mu" style="display:flex;justify-content:space-between"><span>${o.l0 || ''}</span><span>${o.l1 || ''}</span></div>`;
};
// Petite carte de statistique (titre, valeur, sous-titre).
const stT = (l, v, s) =>
  `<div class="card"><div class="mu">${l}</div><b style="font-size:19px">${v}</b>${s ? `<div class="mu">${s}</div>` : ''}</div>`;
// Calcule la plus longue série (victoires consécutives, etc.).
function stStreak(L, f) {
  let b = 0,
    c = 0;
  L.forEach((x) => {
    if (f(x)) {
      c++;
      b = Math.max(b, c);
    } else c = 0;
  });
  return b;
}
// Page « Statistiques » : Club, Joueurs, Finances, Records, avec graphiques.
function statView() {
  const K = stK(),
    t = me(),
    sub = V.sts || 'cl',
    L = K.log.filter((x) => x.s == S.season),
    tabs = [
      ['cl', '🏟 Club'],
      ['jo', '👤 Players'],
      ['fi', '💰 Finances'],
      ['re', '🏅 Records'],
    ];
  let h = `<div class="ctl wide" style="margin-bottom:8px;flex-wrap:wrap">${tabs.map(([k, l]) => `<button class="${sub == k ? 'p' : ''}" onclick="V.sts='${k}';render()">${l}</button>`).join('')}${hp('stat')}</div>`;
  if (sub == 'cl') {
    const rk = stdg(grpOf(t)).indexOf(t) + 1,
      ts = t.ts || { n: 0, sh: 0, ot: 0, ps: 0, po: 0, fa: 0 },
      n = ts.n || 1,
      cum = L.reduce((a, x) => {
        a.push((a.length ? a[a.length - 1] : 0) + (x.g > x.c ? 3 : x.g == x.c ? 1 : 0));
        return a;
      }, []),
      dg = L.reduce((a, x) => {
        a.push((a.length ? a[a.length - 1] : 0) + x.g - x.c);
        return a;
      }, []),
      hm = L.filter((x) => x.h),
      aw = L.filter((x) => !x.h),
      rec = (a) => {
        const w = a.filter((x) => x.g > x.c).length,
          d = a.filter((x) => x.g == x.c).length;
        return w + 'V ' + d + 'N ' + (a.length - w - d) + 'D';
      };
    h += `<h2>Season ${S.season}</h2><div class="stg2 wide">${stT('Table', rk + 'e', 'out of ' + grpOf(t).length)}${stT('Points', t.pts, t.pl + ' matches')}${stT('Record', t.w + 'V ' + t.d + 'N ' + t.l + 'D')}${stT('Goals', t.gf + ' – ' + t.ga, 'diff. ' + (t.gf - t.ga > 0 ? '+' : '') + (t.gf - t.ga))}${stT('Possession', ts.n ? Math.round(ts.po / n) + ' %' : '–')}${stT('Shots / match', ts.n ? (ts.sh / n).toFixed(1) : '–', ts.sh ? 'including ' + Math.round((100 * ts.ot) / ts.sh) + '% on target' : '')}${stT('Passes / match', ts.n ? Math.round(ts.ps / n) : '–')}${stT('Fouls / match', ts.n ? (ts.fa / n).toFixed(1) : '–')}</div>`;
    h += `<div class="card"><b>Position match by match</b>${stSp(
      L.map((x) => x.rk),
      { inv: 1, min: 1, max: grpOf(t).length, l0: 'MD1', l1: 'MD' + L.length },
    )}</div><div class="card"><b>Cumulative points</b>${stSp(cum, { min: 0, l0: 'MD1', l1: 'MD' + L.length })}</div><div class="card"><b>Cumulative goal difference</b>${stSp(dg, { l0: 'MD1', l1: 'MD' + L.length, c: '#2fb36b' })}</div>`;
    h += `<div class="card"><b>Home / away</b><div class="mu">Home: ${rec(hm)} · Away: ${rec(aw)}</div><div class="mu">Recent form: ${
      (S.form || '')
        .slice(-6)
        .split('')
        .map(
          (c) =>
            `<i style="display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:3px;vertical-align:-1px;background:${c == 'V' ? '#2fb36b' : c == 'D' ? '#e5484d' : '#8d99ae'}"></i>`,
        )
        .join('') || '–'
    }</div></div>`;
    h +=
      `<h2>Previous seasons</h2><div class="card wide" style="overflow:auto">` +
      (K.se.length
        ? `<table class="rkt"><tr><th>Season</th><th>Rank</th><th>Pts</th><th>W-D-L</th><th>Goals</th></tr>` +
          K.se
            .slice()
            .reverse()
            .map(
              (x) =>
                `<tr><td>${x.s}</td><td>${x.rk}e</td><td>${x.pts}</td><td>${x.w}-${x.d}-${x.l}</td><td>${x.gf}-${x.ga}</td></tr>`,
            )
            .join('') +
          `</table>`
        : '<div class="mu">No season finished yet. Statistics have been recorded since update 1.27.</div>') +
      `</div>`;
    if (K.hs.length)
      h +=
        `<h2>Best of each season</h2><div class="card wide" style="overflow:auto"><table class="rkt"><tr><th>Season</th><th style="text-align:left">Scorer</th><th style="text-align:left">Assister</th><th style="text-align:left">Goalkeeper</th></tr>` +
        K.hs
          .slice()
          .reverse()
          .map(
            (x) =>
              `<tr><td>${x.s}</td>${[x.g, x.a, x.sv].map((v) => `<td style="text-align:left">${v ? v[0] + ' <span class="mu">(' + v[2] + ')</span>' : '–'}</td>`).join('')}</tr>`,
          )
          .join('') +
        `</table></div>`;
  } else if (sub == 'jo') {
    const car = V.stc == 'c',
      rows = t.sq
        .map((p) => {
          const o = p.ss || {},
            c = p.cr || {},
            g = (car ? c.g || 0 : 0) + (p.g || 0),
            f = (k) => (car ? c[k] || 0 : 0) + (o[k] || 0);
          return { p, g, a: f('a'), sh: f('sh'), ot: f('ot'), sv: f('sv'), cs: f('cs'), mm: f('mm') };
        })
        .sort((a, b) => b.g + b.a - (a.g + a.a) || b.sv - a.sv);
    h +=
      `<div class="ctl wide" style="margin-bottom:8px"><button class="${car ? '' : 'p'}" onclick="V.stc='s';render()">Season</button><button class="${car ? 'p' : ''}" onclick="V.stc='c';render()">Career at the club</button></div><div class="card wide" style="overflow:auto"><table class="rkt"><tr><th></th><th style="text-align:left">Player</th><th>⚽</th><th>🎯</th><th>Shots</th><th>Acc.</th><th>🧤</th><th>CS</th><th>⭐</th></tr>` +
      rows
        .map(
          (r, i) =>
            `<tr><td class="mu">${r.p.p}</td><td style="text-align:left"><b>${r.p.n}</b></td><td>${r.g}</td><td>${r.a}</td><td>${r.sh}</td><td>${r.sh ? Math.round((100 * r.ot) / r.sh) + '%' : '–'}</td><td>${r.p.p == 'GK' ? r.sv : '–'}</td><td>${r.p.p == 'GK' ? r.cs : '–'}</td><td>${r.mm}</td></tr>`,
        )
        .join('') +
      `</table></div><div class="mu">⚽ goals · 🎯 assists · Acc. = shots on target · 🧤 saves · CS = clean sheets · ⭐ players of the match. Assists are credited after each match.</div>`;
  } else if (sub == 'fi') {
    const all = K.log.map((x) => x.cash),
      cs = L.map((x) => x.cash),
      e = Object.entries(S.fn),
      R = e.filter(([, a]) => a > 0).reduce((a, x) => a + x[1], 0),
      D = -e.filter(([, a]) => a < 0).reduce((a, x) => a + x[1], 0),
      sl = t.sq.reduce((a, p) => a + sal(p), 0);
    h +=
      `<div class="stg2 wide">${stT('Budget', money(S.cash))}${stT('Income (season)', '+' + money(R))}${stT('Expenses (season)', '−' + money(D))}${stT('Result', (R - D >= 0 ? '+' : '') + money(R - D))}${stT('Wage bill', sl + '/match')}${stT('Sponsors', spons() + '/match')}${stT('Ticketing', gate(), 'per home match')}${stT('Cash record', all.length ? Math.max(...all) : S.cash)}</div><div class="card"><b>Cash this season</b>${stSp(cs, { l0: 'MD1', l1: 'J' + cs.length })}</div><div class="card"><b>Cash since the start</b>${stSp(all, { l0: '1st match', l1: 'last match', c: '#d6891a' })}</div><div class="card"><b>Main items</b><table class="rkt">` +
      e
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
        .slice(0, 8)
        .map(
          ([c, a]) =>
            `<tr><td style="width:auto;text-align:left">${c}</td><td style="color:${a > 0 ? 'var(--ok)' : '#d33'}"><b>${a > 0 ? '+' : ''}${a}</b></td></tr>`,
        )
        .join('') +
      `</table></div>`;
  } else {
    const A = K.log,
      best = (f) => A.reduce((b, x) => (!b || f(x) > f(b) ? x : b), null),
      bw = best((x) => x.g - x.c),
      bl = best((x) => x.c - x.g),
      bg = best((x) => x.g),
      W = A.filter((x) => x.g > x.c).length,
      N = A.filter((x) => x.g == x.c).length,
      fm = (x) => (x ? `${x.g}-${x.c} vs ${x.o} <span class="mu">(S${x.s} · MD${x.d})</span>` : '–'),
      bs = K.se.length ? K.se.reduce((b, x) => (x.rk < b.rk ? x : b)) : null,
      top = t.sq.map((p) => [p, (p.cr ? p.cr.g : 0) + (p.g || 0)]).sort((a, b) => b[1] - a[1])[0];
    if (!A.length)
      h += `<div class="card mu">No match recorded yet: play a matchday to start your records.</div>`;
    else
      h += `<div class="stg2 wide">${stT('Matches played', A.length)}${stT('Wins', W, Math.round((100 * W) / A.length) + ' %')}${stT('Draws / defeats', N + ' / ' + (A.length - W - N))}${stT(
        'Goals scored',
        A.reduce((a, x) => a + x.g, 0),
      )}${stT(
        'Goals conceded',
        A.reduce((a, x) => a + x.c, 0),
      )}${stT('League titles', S.titles || 0)}</div><div class="card"><table class="rkt"><tr><td style="width:auto;text-align:left">Biggest win</td><td>${bw && bw.g > bw.c ? fm(bw) : '–'}</td></tr><tr><td style="width:auto;text-align:left">Heaviest defeat</td><td>${bl && bl.c > bl.g ? fm(bl) : '–'}</td></tr><tr><td style="width:auto;text-align:left">Highest-scoring match</td><td>${fm(bg)}</td></tr><tr><td style="width:auto;text-align:left">Longest winning run</td><td>${stStreak(A, (x) => x.g > x.c)}</td></tr><tr><td style="width:auto;text-align:left">Longest unbeaten run</td><td>${stStreak(A, (x) => x.g >= x.c)}</td></tr><tr><td style="width:auto;text-align:left">Run without conceding</td><td>${stStreak(A, (x) => x.c == 0)}</td></tr><tr><td style="width:auto;text-align:left">Best final position</td><td>${bs ? bs.rk + ' (season ' + bs.s + ')' : '–'}</td></tr><tr><td style="width:auto;text-align:left">Top scorer (current squad)</td><td>${top && top[1] ? top[0].n + ' (' + top[1] + ')' : '–'}</td></tr></table></div>`;
  }
  return h;
}
/* Académie */
// Axes de formation de l'académie et leur effet.
const ACX = ['All-round', 'Rating', 'Flux'],
  ACXD = ['Balanced progression', 'Rating +40%, slower Flux', 'Flux ×2, slower rating'];
// Équipe de League du joueur (même quand il est en Cup).
const lgT = () => (S.ctx == 'C' ? (S.alt && S.alt.teams && S.alt.teams[S.alt.t]) || me() : me());
// Nombre maximum de jeunes dans le centre de formation (augmente avec le niveau du staff).
const acCap = () => 4 + (stL('y') || 0) + (skV('f4') ? 2 : 0);
// Accès aux données de l'académie de la partie.
function acG() {
  if (!S.ac) {
    S.ac = { y: [], sc: 0 };
    acIntake(2, 1);
  }
  return S.ac;
}
// Arrivée de nouveaux jeunes talents dans l'académie.
function acIntake(n, sil) {
  if (!S.ac) S.ac = { y: [], sc: 0 };
  const A = S.ac,
    U = new Set(
      S.teams
        .concat(S.alt && S.alt.teams ? S.alt.teams : [])
        .flatMap((x) => (x.sq || []).filter(Boolean).map((p) => p.n))
        .concat(A.y.map((y) => y.n)),
    ),
    y0 = stL('y') || 0,
    add = [];
  for (let k = 0; k < n && A.y.length < acCap(); k++) {
    const age = 15 + ((Math.random() * 3) | 0),
      pos = Math.random() < 0.12 ? 0 : 1 + ((Math.random() * 3) | 0),
      pt = Math.min(
        96,
        Math.round(
          58 +
            y0 * 3.2 +
            skV('f3') +
            skV('f4') * 2 +
            mgb('ed') +
            Math.random() * 22 +
            (Math.random() < 0.06 ? 10 : 0),
        ),
      ),
      o = Math.round(33 + (pt - 58) * 0.15 + Math.random() * 6 + (age - 15) * 2.5 + y0),
      y = {
        ...nomNG(planet(lgT().name), U),
        p: POS[pos],
        o,
        pt,
        age,
        f: Math.round(35 + Math.random() * 45 + y0 * 2),
        ax: 0,
        mt: null,
        xp: 0,
      };
    A.y.push(y);
    add.push(y);
  }
  if (!sil && add.length)
    mail('Academy', 'New young talents: ' + add.map((y) => y.n).join(', ') + '.');
  return add;
}
// Étoiles de potentiel d'un jeune (1 à 5).
const acStar = (pt) =>
  '★'.repeat(pt >= 90 ? 5 : pt >= 82 ? 4 : pt >= 74 ? 3 : pt >= 66 ? 2 : 1) +
  '☆'.repeat(5 - (pt >= 90 ? 5 : pt >= 82 ? 4 : pt >= 74 ? 3 : pt >= 66 ? 2 : 1));
// Multiplicateur de progression apporté par le mentor.
function acMul(y) {
  const m = y.mt && lgT().sq.find((p) => p.n == y.mt);
  return m
    ? 1 +
        Math.min(0.35, Math.max(0, m.o - 60) / 100) +
        (m.p == y.p ? 0.15 : 0) +
        ((m.age || 25) >= 27 ? 0.1 : 0)
    : 1;
}
// Ajoute un jeune promu à l'effectif principal.
function acPush(y, t) {
  t.sq.push({
    n: y.n,
    p: y.p,
    o: y.o,
    e: 100,
    f: Math.round(y.f),
    g: 0,
    og: t.name,
    age: y.age,
    ct: 3,
    mp: 0,
    pt: y.pt,
    mo: 70,
    yg: 1,
  });
}
// Chaque jour : les jeunes progressent.
function acTick() {
  if (S.mode == 'C' || !S.staff) return;
  const A = acG();
  A.y.forEach((y) => {
    const gap = Math.max(0.2, Math.min(1.4, (y.pt - y.o) / 15)),
      m = acMul(y),
      ax = [
        [1, 1],
        [1.4, 0.3],
        [0.7, 2],
      ][y.ax || 0];
    if (y.o < y.pt) {
      y.xp += ((14 + 3 * (stL('y') || 0)) * gap * m * ax[0]) / 7;
      if (y.xp >= 100) {
        y.xp -= 100;
        y.o = Math.min(y.pt, y.o + 1);
      }
    }
    y.f = fluK(y) == 'none' ? 0 : Math.min(99, y.f + 0.035 * ax[1] * m);
  });
}
// Fin de saison : les jeunes vieillissent ; ceux de 20 ans rejoignent l'équipe première.
function acYear() {
  const A = acG(),
    t = lgT(),
    pr = [],
    rl = [];
  A.sc = 0;
  A.y.slice().forEach((y) => {
    y.age++;
    y.xp = 0;
    if (y.age >= 20) {
      A.y.splice(A.y.indexOf(y), 1);
      if (sqN(t) < 15) {
        acPush(y, t);
        pr.push(y.n + ' (rating ' + y.o + ')');
      } else rl.push(y.n);
    }
  });
  const ad = acIntake(2 + skV('f4'), 1);
  mail(
    'Academy: end-of-season review',
    (pr.length ? 'Promoted to the first team at 20: ' + pr.join(', ') + '.\n' : '') +
      (rl.length ? 'Released for lack of space in the squad: ' + rl.join(', ') + '.\n' : '') +
      (ad.length
        ? 'New intake: ' + ad.map((y) => y.n + ' (' + y.p + ', ' + y.age + ' yrs)').join(', ') + '.'
        : 'The academy is full: no new recruits.') +
      '\n\nOpen the Academy tab to choose their focus and their mentor.',
  );
}
// Bouton « Promouvoir » : intègre un jeune à l'équipe première.
function acPromo(i) {
  const A = acG(),
    y = A.y[i],
    t = lgT();
  if (!y) return;
  if (sqN(t) >= 15) {
    A.note = 'Squad full (15 players max): sell or release a player before promoting.';
    return render();
  }
  A.y.splice(i, 1);
  acPush(y, t);
  A.note = y.n + ' joins the first team.';
  mail('Promotion: ' + y.n, y.n + ' (rating ' + y.o + ') joins the professional squad.');
  save();
  render();
}
// Bouton « Libérer » : renvoie un jeune (avec confirmation).
function acRel(i) {
  const A = acG(),
    y = A.y[i];
  if (!y) return;
  if (V.acr != i) {
    V.acr = i;
    return render();
  }
  V.acr = null;
  A.y.splice(i, 1);
  A.note = y.n + ' has left the academy.';
  save();
  render();
}
// Choisit l'axe de formation d'un jeune.
function acAx(i, v) {
  const y = acG().y[i];
  if (y) {
    y.ax = v;
    save();
    render();
  }
}
// Choisit le mentor d'un jeune.
function acMt(i, k) {
  const A = acG(),
    y = A.y[i];
  if (!y) return;
  const n = k === '' ? null : lgT().sq[+k].n;
  if (n)
    A.y.forEach((z) => {
      if (z.mt == n) z.mt = null;
    });
  y.mt = n;
  save();
  render();
}
// Bouton « Chercher un talent » (coûte des crédits).
function acScout() {
  const A = acG();
  if ((A.sc || 0) >= 2 || S.cash < 250 || A.y.length >= acCap()) return;
  tx('Recruitment', -250);
  A.sc = (A.sc || 0) + 1;
  const y = acIntake(1, 1)[0];
  if (y) {
    y.pt = Math.min(97, y.pt + 4);
    y.o += 2;
    A.note = 'A scout has spotted ' + y.n + ' (' + y.p + ', ' + y.age + ' yrs).';
  }
  save();
  render();
}
// Ouvre l'onglet Staff du marché et met en surbrillance l'encadré du staff k (quelques secondes), pour guider le joueur.
function stHl(k) {
  V.tab = 'mkt';
  V.mt = 'st';
  V.hl = k;
  render();
  setTimeout(() => {
    const e = document.querySelector(`.stfc[data-k="${k}"]`);
    if (e) e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, 60);
  setTimeout(() => {
    if (V.hl == k) V.hl = 0;
    document.querySelectorAll('.stfh').forEach((x) => x.classList.remove('stfh'));
  }, 4500);
}
// Page « Formation » (centre de formation interactif).
function acView() {
  if (S.mode == 'C') return '';
  const A = acG(),
    t = lgT(),
    cap = acCap(),
    cn = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' },
    px = { GK: 30, DEF: 95, MID: 165, ATT: 240 },
    cnt = {};
  const field = `<svg viewBox="0 0 300 92" style="width:100%;max-width:420px;display:block;border-radius:10px"><rect width="300" height="92" fill="#2e8b57"/><rect x="4" y="4" width="292" height="84" fill="none" stroke="#fff9" stroke-width="1.5"/><line x1="150" y1="4" x2="150" y2="88" stroke="#fff9"/><circle cx="150" cy="46" r="14" fill="none" stroke="#fff9"/><rect x="4" y="26" width="26" height="40" fill="none" stroke="#fff9"/><rect x="270" y="26" width="26" height="40" fill="none" stroke="#fff9"/>${A.y
    .map((y) => {
      const k = (cnt[y.p] = (cnt[y.p] || 0) + 1);
      return `<circle cx="${px[y.p] + (k % 2 ? 0 : 16)}" cy="${12 + ((k * 19) % 72)}" r="6.5" fill="${cn[y.p]}" stroke="#fff" stroke-width="1.5"/>`;
    })
    .join('')}</svg>`;
  const mts = t.sq.map((p, i) => [p, i]).sort((a, b) => b[0].o - a[0].o);
  return (
    `<div class="card wide"><div class="ctl" style="justify-content:space-between"><b>🎓 Academy</b>${hp('ac')}<span class="mu">Academy level ${stL('y') || 0} · seats ${A.y.length}/${cap}</span>${vwBtn()}</div>${field}<div class="mu" style="margin-top:6px">Youngsters improve every day. At 20, they automatically join the first team (if the squad isn't full). At the end of each season, new talents arrive.</div><div class="ctl" style="margin-top:6px"><button onclick="acScout()" ${(A.sc || 0) >= 2 || S.cash < 250 || A.y.length >= cap ? 'disabled' : ''}>🔎 Look for a talent (250 cr.) ${A.sc || 0}/2</button><button onclick="stHl('y')">⬆ Upgrade the academy</button></div>${A.note ? `<div style="margin-top:6px"><b>${A.note}</b></div>` : ''}</div>` +
    (A.y.length
      ? `<div class="${V.vw == 'l' ? '' : 'acg '}wide">` +
        A.y
          .map(
            (y, i) =>
              V.vw == 'l'
                ? `<div class="row" style="flex-wrap:wrap;gap:8px;border-left:4px solid ${cn[y.p]}"><span class="pos">${y.p}</span><span class="nm"><b>${y.n}</b> <span class="mu">${y.age} yrs · lvl ${y.o} · Fl ${Math.round(y.f)} · ${Math.round(y.xp)}% to the next level</span> <span style="color:#d6891a;letter-spacing:1px" title="Estimated potential">${acStar(y.pt)}</span></span><select onchange="acAx(${i},+this.value)" title="Training focus">${ACX.map((n, j) => `<option value="${j}" ${(y.ax || 0) == j ? 'selected' : ''}>${n}</option>`).join('')}</select><select onchange="acMt(${i},this.value)" title="Mentor"><option value="">Mentor: none</option>${mts.map(([p, k]) => `<option value="${k}" ${y.mt == p.n ? 'selected' : ''}>${p.n} (${p.p} ${p.o})</option>`).join('')}</select><button class="p" onclick="acPromo(${i})">⬆ Promote</button><button onclick="acRel(${i})">${V.acr == i ? 'Confirm?' : 'Release'}</button></div>`
                : `<div class="card acc" style="border-top:4px solid ${cn[y.p]}"><div class="ctl" style="flex-wrap:nowrap;gap:10px">${gg(0, { f: y.xp / 100, t: y.o, l: 'Rating', size: 84, c: 'var(--ac)' })}<div style="flex:1;min-width:0"><b>${y.n}</b><div class="mu">${y.p} · ${y.age} yrs · Fl ${Math.round(y.f)}</div><div style="color:#d6891a;letter-spacing:1px" title="Estimated potential">${acStar(y.pt)}</div></div></div><div class="mu" style="margin-top:6px">Training focus</div><select onchange="acAx(${i},+this.value)">${ACX.map((n, j) => `<option value="${j}" ${(y.ax || 0) == j ? 'selected' : ''}>${n}</option>`).join('')}</select><div class="mu">${ACXD[y.ax || 0]}</div><div class="mu" style="margin-top:6px">Mentor${y.mt ? ' (bonus ×' + acMul(y).toFixed(2) + ')' : ''}</div><select onchange="acMt(${i},this.value)"><option value="">— None —</option>${mts.map(([p, k]) => `<option value="${k}" ${y.mt == p.n ? 'selected' : ''}>${p.n} (${p.p} ${p.o})</option>`).join('')}</select><div class="ctl" style="margin-top:8px"><button class="p" onclick="acPromo(${i})">⬆ Promote</button><button onclick="acRel(${i})">${V.acr == i ? 'Confirm?' : 'Release'}</button></div></div>`,
          )
          .join('') +
        `</div>`
      : `<div class="card mu">No youngsters yet. New talents arrive at the end of the season, or look for one now.</div>`) +
    `<div class="mu" style="margin:8px 0">The circle shows progress towards the next level. An experienced mentor (high rating, same position, aged 27 or over) speeds up development.</div>`
  );
}

// Ferme l'écran d'introduction pour de bon (mémorisé dans le navigateur).
function introOk() {
  try {
    localStorage.setItem('gm_intro2', '1');
  } catch (e) {}
  V.intro = 0;
  render();
}
// Écran d'introduction : explique que le jeu est un projet de fan.
function introView() {
  return `<div class="intro"><div class="intr"><p>This game was very heavily inspired by the original work <b>Galactik Football</b>, but takes a great many liberties on several points.</p><p>It was “vibe coded” with Claude and uses a licence that does not belong to it. It is <b>free</b> and will stay that way: it is just one fan's vision.</p><p class="intw"><b>Disclaimer</b>: Galactik Manager is an <b>unofficial fan project</b>, entirely <b>free and with no profit motive</b> (no ads, no purchases, no donations). It is <b>not affiliated with, endorsed by or sponsored by</b> the rights holders of “Galactik Football”, whose names, characters and universe remain the property of their owners.</p><button class="p" id="introb" onclick="introOk()">Continue</button></div><div class="intb"><div class="intg"></div><b>Galactik Manager</b></div></div>`;
}
// Mémoire de vérification (évite de refaire un travail déjà fait).
let PDK = '';
// Prénoms féminins utilisés pour renommer certains joueurs.
const PDF_N = [
  'Lyra',
  'Vela',
  'Seren',
  'Ione',
  'Zara',
  'Elin',
  'Kira',
  'Sela',
  'Mara',
  'Tessa',
  'Livia',
  'Neva',
  'Aria',
  'Elara',
  'Syla',
  'Orla',
];
// Remplace les prénoms masculins par des prénoms féminins pour les équipes où les joueurs sont
// féminins.
function pdFix() {
  try {
    if (!S) return;
    const k = S.season + ':' + S.day + ':' + S.ctx + ':' + (S.teams || []).length;
    if (PDK == k) return;
    PDK = k;
    S.pdm = S.pdm || {};
    const fem = new Set(
        'Nyra Iris Juno Mira Wren Sable Nova Kaya Opal Talia Xara Yara'.split(' ').concat(PDF_N),
      ),
      L = [];
    [S.teams, S.alt && S.alt.teams].forEach((a) =>
      (a || []).forEach((t) => t.sq.forEach((p) => L.push([p, t.name]))),
    );
    Object.values(S.free || {}).forEach((a) => (a || []).forEach((p) => L.push([p, p.og || ''])));
    const U = new Set(L.map((x) => x[0].n));
    L.forEach(([p, tn]) => {
      if (planet(p.og || tn) != 'Paradisia' || p.n.indexOf(' ') < 0) return;
      if (S.pdm[p.n]) {
        p.n = S.pdm[p.n];
        return;
      }
      const [f, ...r] = p.n.split(' ');
      if (fem.has(f) || !AN.includes(f)) return;
      const o = p.n;
      let nn,
        q = 0;
      do {
        nn = PDF_N[(q + o.length * 3 + f.charCodeAt(0)) % PDF_N.length] + ' ' + r.join(' ');
        q++;
      } while (U.has(nn) && q < 40);
      if (U.has(nn)) return;
      U.add(nn);
      S.pdm[o] = nn;
      p.n = nn;
    });
  } catch (e) {}
}
// Mémoire de vérification pour les genres.
let GFK = '';
// Applique les genres par planète (Cyclops masculins, Rykers et Hektonïa féminines, Technoids sans
// genre).
function gFix() {
  try {
    if (!S) return;
    const k = S.season + ':' + S.day + ':' + S.ctx + ':' + (S.teams || []).length;
    if (GFK == k) return;
    GFK = k;
    S.gdm = S.gdm || {};
    const fem = new Set([...GFW].concat(PDF_N)),
      male = AN.filter((f) => !fem.has(f)),
      L = [];
    [S.teams, S.alt && S.alt.teams].forEach((a) =>
      (a || []).forEach((t) => t.sq.forEach((p) => L.push([p, t.name]))),
    );
    Object.values(S.free || {}).forEach((a) => (a || []).forEach((p) => L.push([p, p.og || ''])));
    const U = new Set(L.map((x) => x[0].n));
    L.forEach(([p, tn]) => {
      const pl = planet(p.og || tn),
        w = pl == 'Cyclopia' ? 'M' : pl == 'Hektonïa' || pl == 'Unadar' ? 'F' : '';
      if (!w || p.n.indexOf(' ') < 0) return;
      if (S.gdm[p.n]) {
        p.n = S.gdm[p.n];
        return;
      }
      const [f, ...r] = p.n.split(' ');
      if (!AN.includes(f) || (w == 'F') == fem.has(f)) return;
      const o = p.n,
        pool = w == 'F' ? PDF_N : male;
      let nn,
        q = 0;
      do {
        nn = pool[(q + o.length * 3 + f.charCodeAt(0)) % pool.length] + ' ' + r.join(' ');
        q++;
      } while (U.has(nn) && q < 60);
      if (U.has(nn)) return;
      U.add(nn);
      S.gdm[o] = nn;
      p.n = nn;
    });
  } catch (e) {}
}
// AFFICHAGE PRINCIPAL : reconstruit tout l'écran à partir de l'état de la partie (S) et de l'état
// de l'écran (V). Appelée après presque chaque action. Si on change un écran, c'est ici qu'il est
// choisi.
function render() {
  // Onglet Tactique : on y arrive toujours sur la vue « Équipe ».
  if (typeof V !== 'undefined' && V) {
    if (V.tab === 'tac' && V.tlast !== 'tac') V.tt = 'eq';
    V.tlast = V.tab;
  }
  if (V && V.mxdg) return;
  if (DND.on && Date.now() - DND.t < 20000) {
    DND.sk = 1;
    return;
  }
  pdFix();
  gFix();
  dbgTick();
  if (V.intro) {
    $('app').innerHTML = introView();
    setTimeout(() => {
      const b = $('introb');
      if (b) b.focus();
    }, 50);
    return;
  }
  mkSync();
  lgSync();
  mailFlush();
  const a = {
    set innerHTML(v) {
      // Garde la position de défilement quand on reste sur la même page (sélection d'un joueur, menu déroulant…),
      // pour que l'écran ne « saute » pas à chaque clic.
      const mn0 = document.querySelector('#app .mn'),
        sy = mn0 ? mn0.scrollTop : 0,
        wy = window.scrollY,
        LS = '.mkl, .mlist, .hscr, .fvtb, .rpev, .tvbd, .pfsc',
        ls = [...document.querySelectorAll('#app ' + LS.split(', ').join(', #app '))].map((e) => e.scrollTop),
        sk = V.tab + '|' + (V.mo ?? '') + '|' + (V.menu ? 'M' : '');
      // Expérience de jeu (js/ux.js) : photo des éléments avant de reconstruire l'écran.
      if (typeof uxPre == 'function') uxPre();
      $('app').innerHTML = lgR(
        addHelp(v) + svBox() + fwBox() + ttBox() + ldBox() + pcBox() + opBox() + psoBox() + (S && !V.menu && !V.cr ? (S.lost ? lgLostView() : lgOver() && !(V.m && !V.m.done) ? lgOverView() : '') : '') + (typeof aucBox == 'function' ? aucBox() : '') + (typeof npBox == 'function' ? npBox() : '') + (typeof vesBox == 'function' ? vesBox() : '') + (typeof tifoBox == 'function' ? tifoBox() : '') + frBox() + mgBox() + fbBox() + legBox(),
      );
      if (V._sk === sk) {
        const mn1 = document.querySelector('#app .mn');
        if (mn1 && sy) mn1.scrollTop = sy;
        if (wy) window.scrollTo(0, wy);
        // Listes défilantes internes (recherche de joueurs, historique…) : on reste à la même position.
        document.querySelectorAll('#app ' + LS.split(', ').join(', #app ')).forEach((e, i) => {
          if (ls[i]) e.scrollTop = ls[i];
        });
      }
      V._sk = sk;
      theme();
      fold();
      barFix();
      icoFix();
      // … puis animation de l'ancienne forme vers la nouvelle (glisser, grandir, flou d'icône).
      if (typeof uxPost == 'function') uxPost();
    },
  };
  if (S && S.day == null) S.day = S.md > 0 ? dateOf(S.md - 1) : 0;
  if (S && S.teams && !S._og) {
    S.teams.forEach((t) =>
      t.sq.forEach((p) => {
        if (!p.og) p.og = p.ln && S.teams[p.ln.own] ? S.teams[p.ln.own].name : t.name;
      }),
    );
    S._og = 1;
  }
  if (V.stp) {
    a.innerHTML = setView();
    return;
  }
  if (V.menu) {
    a.innerHTML = menuView();
    return;
  }
  if (V.hv) {
    a.innerHTML = '<button onclick="V.hv=0;V.menu=1;render()">← Menu</button>' + tutoView();
    return;
  }
  if (V.ed) {
    a.innerHTML = '<div class="edm"></div>' + edView() + profBox();
    return;
  }
  if (S && V.mc) {
    a.innerHTML = mcView();
    return;
  }
  if (!S && !V.cr) V.cr = { mc: mcNew() };
  if (!S && V.cr && (V.cr.step || 1) < 4) {
    a.innerHTML = V.cr.step == 3 ? mcCmp() : V.cr.step == 2 ? mcPas() : mcPre();
    return;
  }
  if (!S && V.cr && V.cr.step == 5) {
    a.innerHTML = mcSav();
    return;
  }
  if (!S) {
    a.innerHTML =
      `<div class="scr"></div><div class="ctl"><button onclick="V.menu=1;render()">← Menu</button>${V.cr && V.cr.mc ? '<button onclick="V.cr.step=3;render()">← Competition</button>' : ''}</div><h1>🌌 Galactik Manager</h1>${clbView()}`;
    return;
  }
  const t = me(),
    end = S.md >= S.fx.length;
  let h = `<h1>${t.em} ${t.name}${ft(t.name)} <span class="mu">· Season ${S.season} · Matchday ${Math.min(S.md + 1, S.fx.length)}/${S.fx.length} · ${fmtDay(S.day)}</span></h1><nav>${[['club', 'Club'], ['tac', 'Tactics'], ['match', 'Match'], ...(tcgOn() ? [['tcg', 'Cards' + (tcgN() ? ' (' + tcgN() + ')' : '')]] : []), ['cal', 'Cal.'], ['mail', '✉️' + (S.mail.filter((m) => m.u).length || '')], ['mkt', 'Market'], ['gest', 'Manage'], ...(S.mode == 'C' ? [] : [['form', 'Academy']]), ['ent', 'Training'], ['fin', 'Finances'], ['car', 'Career'], ['table', 'Table'], ['stat', 'Stats'], ['tuto', 'Help?']].map(([k, l]) => `<button class="${V.tab == k ? 'on' : ''}" onclick="V.tab='${k}';render()">${l}</button>`).join('')}</nav>`;
  if (V.tab == 'club') {
    h += eqSub();
    const sb = V.eq || 'liste';
    if (sb == 'liste') h += eqList(t);
    else if (sb == 'rap') h += eqRap(t);
    else if (sb == 'stt') h += eqStt(t);
    else if (sb == 'plan') h += eqPlan(t);
    else if (sb == 'ves') h += typeof vesView == 'function' ? vesView(t) : '';
    else h += eqPerso(t);
  } else if (V.tab == 'set') {
    h += setView();
  } else if (V.tab == 'nb' && NBU()) {
    h += nbView();
  } else if (V.tab == 'ov') {
    h += ovView();
  } else if (V.tab == 'mkt') {
    h += mktView();
  } else if (V.tab == 'mail') {
    h += mailView();
  } else if (V.tab == 'cal') {
    h += calView();
  } else if (V.tab == 'tac') {
    h += tacView();
  } else if (V.tab == 'tuto') {
    h += tutoView();
  } else if (V.tab == 'gest') {
    h += gestView();
  } else if (V.tab == 'fin') {
    h += finView();
  } else if (V.tab == 'gal') {
    h += galView();
  } else if (V.tab == 'car') {
    h += careerView();
  } else if (V.tab == 'form') {
    h += acView();
  } else if (V.tab == 'ent') {
    h += entView();
  } else if (V.tab == 'dc') {
    h += typeof dcView == 'function' ? dcView() : '';
  } else if (V.tab == 'tcg') {
    h += tcgView();
  } else if (V.tab == 'adv') {
    h += advView();
  } else if (V.tab == 'stat') {
    h += statView();
  } else if (V.tab == 'table') {
    h +=
      (end
        ? S.ctx == 'C'
          ? `<div class="card"><b>🏆 ${S.cup ? (S.cup.champ != null ? 'Champion: ' + S.teams[S.cup.champ].name : 'Knockout stage in progress') : 'Group stage finished'}</b><br>${S.cup ? '' : '<button class="p" style="margin-top:8px" onclick="cupStart()">🏆 Start the knockout stage</button>'}${S.cup && S.cup.champ != null ? '<button class="p" style="margin-top:8px" onclick="newSeason()">New season</button>' : ''}</div>`
          : `<div class="card"><b>🏆 Champion: ${dvTeams(dvOf(me())).sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga))[0].name} (${dvName(dvOf(me()))})</b><br><button class="p" style="margin-top:8px" onclick="newSeason()">New season</button></div>`
        : '') +
      cupView() +
      table() +
      rankView();
  } else {
    const M = V.m;
    if (!M)
      h += `<div class="card"><b>No match in progress</b><div class="mu" style="margin:4px 0 8px">The match starts on its scheduled date. Move forward in the calendar to get there.</div><button class="p" onclick="cont2()">${S.md >= S.fx.length ? (S.ctx == 'C' && !S.cup ? '🏆 Start the knockout stage' : '🏆 See the table') : S.day >= dateOf(S.md) ? '⚽ Play the match' : '▶ Continue to the match'}</button></div>`;
    else {
      if (MAN.on()) {
        h += mxView(M, t);
      } else {
        h += `<div class="card">${M.dby ? `<div class="mu" style="text-align:center">${M.dby == 'C' ? '⚡ CLASSICO' : '🔥 DERBY'}</div>` : ''}<div class="scb"><span class="scn l">${M.t[0].name}</span><span class="score">${M.sc[0]} - ${M.sc[1]}</span><span class="scn r">${M.t[1].name}</span><span class="sct">${M.done ? 'Finished' : M.min + '’'}</span></div>${pitch(M)}<div class="mu">Purple = your team, orange = opponent. The ball takes the colour of the team in possession ${hp('pitch')}</div>${statsBox(M)}`;
        if (!M.done)
          h += `<div class="ctl" style="justify-content:center">${V.iv ? `<button data-fk="mplay" data-ic="1" onclick="stop();render()">⏸ Pause</button>` : `<button class="p" data-fk="mplay" data-ic="0" onclick="loop();render()">▶ ${M.min ? 'Resume' : 'Kick-off'}</button>`}<select onchange="V.sp=+this.value;if(V.iv)loop()"><option value="0" ${V.sp == 0 ? 'selected' : ''}>Slow</option><option value="1" ${V.sp == 1 ? 'selected' : ''}>Normal</option><option value="2" ${V.sp == 2 ? 'selected' : ''}>Rapide</option></select><label>Mentalité <select onchange="me().m=+this.value;me().sty=0">${MENT.map((m, i) => `<option value="${i}" ${i == t.m ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div><div class="mu" style="text-align:center;margin-top:6px">Substitutions left: ${V.sub}</div><div class="ctl" style="justify-content:center;margin-top:6px">${foSel()}</div>`;
        else h += `<button class="p" onclick="cont()">Continue</button>`;
        h += `</div><div class="card log${M.done ? '' : ' cap'}">${
          M.lg
            .slice()
            .reverse()
            .slice(0, M.done ? undefined : LOGN)
            .map((l) => `<div>${l}</div>`)
            .join('') || "<div class='mu'>The match hasn't started.</div>"
        }</div>`;
        if (!M.done) h += squad();
      }
    }
  }
  a.innerHTML = shell(h) + tourBox() + profBox() + (V.tab == 'match' && V.mtc && V.m && !V.m.done && MAN.on() ? mtacBox(V.m) : '');
  if (V.tab == 'match' && V.m) {
    anim();
    MAN.attach();
  }
}
// PRIX D'UN JOUEUR sur le marché (selon sa note et son potentiel). Modifier cette formule change
// toute l'économie des transferts.
const priceBase = (p) => {
    const pt = potOf(p);
    return (p.o * p.o) / 8 + (pt > p.o ? Math.pow(pt - p.o, 2) * (p.pt != null && !p.pd ? 3 : 1) : 0);
  },
  // Prix d'un joueur = valeur selon sa note et son potentiel, ajustée par ses performances de la saison
  // (notes de match, buts, passes, homme du match, arrêts) et par ses statistiques (attributs au-dessus ou en dessous de ce que sa note laisse attendre).
  priceInfo = (p) => {
    const b = priceBase(p);
    let fp = 0,
      fs = 0;
    try {
      const ss = p.ss || {},
        mp = Math.max(0, p.mp || 0),
        rp = p.rp || [];
      if (rp.length >= 3) fp += Math.max(-0.2, Math.min(0.2, (rp.reduce((a, c) => a + c, 0) / rp.length - 6.5) * 0.08));
      if (mp >= 3) {
        const act = p.p == 'GK' ? ((ss.sv || 0) * 0.15 + (ss.cs || 0) * 1 + (ss.mm || 0) * 0.8) / mp : ((p.g || 0) * (p.p == 'ATT' ? 1 : 1.3) + (ss.a || 0) * 0.7 + (ss.mm || 0) * 0.8) / mp;
        fp += Math.max(0, Math.min(0.2, act * 0.25));
      }
      const dv = atDev(p);
      fs = Math.max(-0.12, Math.min(0.12, (dv.reduce((a, c) => a + c, 0) / dv.length) * 0.04));
    } catch (e) {}
    const f = Math.max(0.75, Math.min(1.5, 1 + fp + fs));
    return { b: Math.round(b), fp, fs, v: Math.max(1, Math.round(b * f)) };
  },
  price = (p) => priceInfo(p).v,
  NS = {
    c: ['Coach', 'end-of-season progression'],
    k: ['Physio', 'recovery'],
    a: ['Analyst', 'team strength'],
    y: ['Academy', 'young talents at the end of the season'],
  };
// Pictogrammes du staff (entraîneur : sifflet ; kiné : croix médicale ; analyste : graphique ; centre de formation : toque).
const STI = {
  c: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="5"/><path d="M12.5 12.5L21 9v4l-6 .5M5 4l2.5 3M11 3l-1 3.5"/></svg>',
  k: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7.5v9M7.5 12h9"/></svg>',
  a: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M6 17v-5M11 17V7M16 17v-8M21 17v-11"/><path d="M4 8l5-4 4 3 7-5"/></svg>',
  y: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4L2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6"/></svg>',
};
// Joueurs rares de la série, proposés occasionnellement sur le marché.
const RARE = [
  ['Yuki', 'GK', 74, 'Snow Kids'],
  ['Aarch', 'ATT', 86, 'Snow Kids'],
  ['Artegor Nexus', 'MID', 84, 'Shadows'],
  ['Norata', 'ATT', 88, 'Lightnings'],
  ['Sonny Blackbones', 'MID', 82, 'Pirates'],
  ['Woowamboo', 'MID', 78, 'Lightnings'],
  ['Yewan', 'MID', 75, 'Lightnings'],
  ['Zyria', 'ATT', 80, 'Elektras'],
  ['Nikki 4', 'MID', 79, 'Team Paradisia'],
];
// Joueurs « prismatiques » (cartes spéciales) : [nom, poste, note, équipe, potentiel…].
const PRISM = [
  ['Zéphyra Kaï', 'ATT', 86, 'Lightnings', 96, { a: 19, pt: 97, fic: 1 }],
  ['Oréon Vastar', 'GK', 91, 'Rykers', 92, { a: 27, pt: 93, fic: 1 }],
  ['Nyx-Ilya', 'MID', 77, 'Shadows', 98, { a: 17, pt: 96, fic: 1 }],
  ['Solan Aurek', 'DEF', 89, 'Comet', 93, { a: 24, pt: 94, fic: 1 }],
];
// Logos des équipes (codés en texte) : celui de l'équipe cachée est ici, les autres sont dans js/images.js (LGX).
const LGB = {
    mk: 'iVBORw0KGgoAAAANSUhEUgAAAKYAAADACAMAAAC5++gCAAAAYFBMVEUtJRDgrxugfhtgThr/0RtVAAAZGRoAAADsuBv6whsKDRquiRuXeBorJhrWpxtsWBpVRhpFOho7MxrFmxuGaxq7kxt7YxogHhobGhodHRgcHBocHBkcGxobGxocHBojIxOPugaTAAAAIHRSTlMP/////wP+AP/////////////////////PL09vj7ARE9PSRIQAAA7XSURBVHja7V0Le6O4DiXtLBe/n5DpdLf9///yyrIxhpCWZ9q9t/6mnTQJ4cSSdWRJiOo/R4+X379fDv/Q6ujP+7uG8ffb94b5Wqfx+o1h/vld5/H7zzeF+fIP4tPOGXzwz8s3hPmOSkkFa2AwQVFF378bTJQ3rX1DAkzS+GMlXx0pbyUBJLlcwm+pjpR8dZgRoqYlUeBR8KQ1UfLVt4D59hqVkgd5E6fjMgqPGx5V9LX6epjJCHVNIeks/6Y7SEWrg4xQOXu3s7tbRasDjJBlQSkJs7QuxuTpfcap2suMk2kbjYmKfgnMpJTJCKl6dqjSOO1Q0a0wq3tKOR5TFa0eCnPEjISZOyCjOWVkP39W25nx6qMR0vUn4zkaJ1/TzZKvdjJjsoyfDN/s5M9qo7wTMz4JugQmFU8j/nw/GeaYGVtTLx74vQbj9HYmzDvMuGzs4c9qAzOmFbFM3qXkR2tulYpWxzDjQqCb+XMpzOpTZlw2Jvz517EwR8y4VinnVHQlf1a73LUtY5OLtwDm23JmXAh0wp9vR8B8XceMC1U0WYsr8ufrbpgvv1cz47Ixsr2fBsc+hvkyYsadSnmroiV/vmyGOWXGA0Gu5c/qJGY8mD+rhcx4pWfAXMyf1YdGyI4sxylAbbJz9kPjVJ3JjJv4s1oKcwcz0jBO4M9qJTMKY6ej0DTdcc69suN3GzE9vnxmEX9W95SymXfXorKOhs3nkg3B0bTxfFTFd7vp8YTTWRevuaei1Wwg4z4z3ofZNcNLhDBRwCRdQpWf4PQuf86GSKq7SjnPjHdhTl4g0tbXHlXTJCEL2dyF+SF/VjdKOeaGpTBvnwecdQ+TsDiZnHwEc8J3pYpWt8zYfMSMCQ4pBsChvj8/qmYceoDZENQfk+ea0zsu3sh7GIxTtZIZI0zJiyGK87edUnH1SVMKvZFXOLgln8C8y5/VSmaMMFtajELkzxB/odS6yRJCYMXcfgRz4tkmyVeDETJLmDG+x9XXPMLK6MXcH9n60cKOKiyKBcY/Co6N9wlonKqVzHgzmwMawqbnLmES9kSWwZzjz2olMybdVMPIC5jcfMPRbI7MFafr+LNauWe8WenNNT8p7sCUg7UizC2DOZFugLkmkHFjH2WGKe/C7K16fvg5zCJEIiJM+rRiz/gBzMtdmIOZV/VimNnyhPeG2QyqtXTPOAszkYu5O5u9x8Hq6xqYwY6PYDK6DqbsR+OuNe3m3Z4CpuipfSVMysYw61UwnRhGQYLgbcQP93wCEx8RBSdcB7PeB3PyrOsXCI1ZdULa8HCACRYfrG1461fCzPbRG2FVtG5qDNMmV+orYWangqSf8J/v4SNM6j39cpji0tz3N0cG9UthwiqaeO/N4Mh9BczoVt6+IFyJkzhbj3Xz0bMZhrzjLaDnHl6PbAEGFWm/hHnBp86GqdErmiVWWmvOnHOM696Fsb0TVXwZHKY+F2YIbHzwWvE7R0Fu37MiLrIZ5mPHVqFrAT+QfNa1ANFpBXwNf4IQRdyvG3gm/AV/iihbE/4GPcGnhAlvDIedCtMrOLsCqoETdfDPa2rCbgyAKZSlskLAX9qo2nBcSVzx2jwrfMoyeL+mHdfnwuz0ADP883hO2sEkdThDyogrPDKwcIxHmB2gxT/DD4cfTZW358K0KPj4Y69wSlFbkGIQtdZxcV/xEQhcPJt4iA2zG58KQhco/58l9APzB+YPzP8/mFTrOd8jBOlu/RO9LeW5G2YInnSTbIz2rHWwey+dubqPZ29KIG+HaUUOLOsyfKoYJFwc75TWGh5LpguPDRx53GzW2Uc5G6ZUOUBcnLCTQ9hdBs/CcFnGIXUKGcMW0z0CpibhNBhTleOgFMzkM8zkc8fgLyddmNwcQMZQHOKUxDwAJgvBa01GGy8E3WXvndZG9hs4Pt6TGqr69MupMAXCi+e0/USRMvAeA/l5j9mKQeoh8A2HSnE2TNzTuiTBCMwiykkMl+YII+lB4TN4KNGnwwyxTGllzpylBN+NVTRFXrDAKU2ZwzwXZmPh3KzDcDNKnCh6J/AQ5Y6TzsLSijD92TAxMnwRmrcSV3zdtmAnm5nztkNaMKoHYGy9tTib5wpdCMxOQjA9Sv1KOxkSa0zOoAxpwQiUX54pRjgbiPBjCJ4KcR5MqlgwRcRjbCgsBAFEBByubkyhI2HlCx/K8xvx3NQp9E1U0FBLnabnzSaHeXDk0kWuCes5Bu3FROrXiDJllNuaOng9xd99sEr+lz8RJgSvhZWqjfMSQsD9Ih5JHZZVniywYIBIwxtjNpswJYWZDeodBVPExKTtly/lKQNCR1IHE1XYJ9qGr+CCDYrUJFBNF5r4LTBtojvM0sFprjnnhVJPYa2AcmRBw7wrmU0sUG1zOkwQYSD0NjocxccxFnw4SBHIZuKpORcQGozVwgcYGo3auTA51BJxNNBZ5jFH0BdQSHvDr/BM2+ERxJtER+JM3WzIE0gw0Z3L5KOLXLmn1+lhHawf/Eocc6MtKZ3AU1Y6HAUrFtkxCnKaypxx01ybFCQdGqaenQXToIUmKswc+jg2bzLsKNNy6wc0wY8SycQT0Bn4ACrMGTApczbMg5Z9ttf0DlmuL2pm0//gCUMQDlVWx1Q+lKxQI5fkCdbD5GHPBRU8pDcnuneMhrT+fDGFBqualnrMqnMW9FudAjPolafo70aXR/eO8bik49abHGD2R4fvfBJMtOodRaZUUYJslAC+u4YGmFbFnQZqiT5nCUXFY2E6mjBjJmSmaX1Vk2ylu4mOgOEUuIS4hN0d4ZbMlrAcAhMLC4hnv2Tn8FgBk2u4a26qeMRNas7DihH4qO2aXx4nsz3HIKGkSGtVPiD4xk3rDZ8AVeMEFQv2JxJrC99TKOuaZplqbjHvIkoUPeM2nV/j5tyP0qqwUYJMBR2ZfseeaNJiQ9EyLGPLDTDRs3GRv9uYOU3ypSVOZjV8uFNiXGD13NMYiwZs2eVbq2F2rdeQ5G2pzavZZBuZimdyGZYIlRQY62KjglgXH8F2T8GuT50AU4cENOMW/bhkMdtJ1fBQZAfOswcvmLNRPWwMMhhIzLEQGTMnwIwEclGpVidsDeEhKxhxcg0MbC1YMyqHFaKLMGO59BLt3ESWqGMavcXIfRdZOhg3oY9BZ110o9FHsam86hQWSvUPUBQZ5ob/Qje3KwSnbuzltc41zxpB/8Ktsy5iISfAtMntdejMxUPk4MDrGV1LMJNuwE7NdIRxUkaWjjdIVsZKRYgG9G6lGTY+ZibQ1q8gkRwpMBRGuFi/do5BAiOjVXTfcbHDniusIp+1084oG8Pq1QZ9/bgIQX9DlKbVy1L/G2CCgZGN9L0shYg07YYtzw1MtJ7o/8KbRar1uvJLEwLeJ3F6kiDv91z+F06fS2vh2txcEAIbSbDlLC4fJVKdNO+3dmcuoXCci/W3qR6pTZWGsJzGe0oOkSIbPxveHAPFrP+2J3J6WrehQp7w4IHERQPKJwwwqRt5RlcGs90lTQiGKB82Xzt7YOCQ5BJ2YsM+gVMdGQhrIRsJVR50SARp4STGD3WYQtKFLxbpkzT6zGgx5n8aBykzj7vtlkbNi+Xf4fRM4aVVmoF3wVK6pW0pukZQbE1wY0qcOTeoLTychl9D6Y5DDpSYkgKbyvtrXBpIWYJLL9ue4sFlr1NOwfsrC5N+PTn2ziNjMhN9x3D+5CUVKRZScnbgddnD1DFxILuzq7r6qwh8CrHInMbKKRbOyg0mRglTWIeTfhGencnIDuRziNR0dZEh6guhk0XQQz2vxH25zlX6/PycZd6faXQfZKbs/kKRdNGAK4KNweWPKaG+6vj8RHUqJ5Ww7FMQME2caAqYPcGjrx+CjdJcUw2qfkxhpFCslQ3rfNg/ejKWb55NMdSaB8jGe+8a2TL1sCIKap5kXNBMiIFR0r5N1l0Rv0Rfv4ZYSRQBX1nysavWwxfp3TBdoiR9WWOwdQjpEC1yep2oB5akFKdlwJTZM5IRJidFgIZB6mK4JLCtH1k5M5CjFvrJm3JXhzAzHMOhiEYlgy+7Bxf4wHXCYCYvzIc9LlR26CHQGWD2ziRcfRZefuLgsV9atb7EZ38dEmy7+0ntN2AiCp2RbKL6l324ZId+TfGZdWQSenUJZu/zDm9oRf1VNXIiX82SYMUSC3SJkmbKyTu+pJQP7ScA86IsWMGwa15r+A7Hbf2FFYegoMYUsUyDZN4WO3YqrDGb1PLEwsiwK3Ogobb+3vWbLXr0sj4J5kH9RcIaApjtUSgnFzAe1UIorKG2vnB6WDuiDDNmvg7qhWICbTcdPbB/yhNdf6nyAqeE1Y0+phtNglVHmEc1C0u8A9s4e0hXp/LC7763w+WgrkcM4p9O1Md0Srrky+gPbtcDmw4m2sOb+pQtHtojmh9BWliwnfIed5F+mzbMyG1H9yx1gLnnA2jfU/R52jCjaD/idzfmEiAOtb99l59rPxIaQr7OTPiWIZnQ2/v1jRTv9f1+a5y9xskxYfYZofa2+/7aRkMLWJhd7RGN+v4sbdu0yThBRVot9rQ9/Lxt07Qz2xb+DBWz1919Tt92thRbMCvr3aP1LcX2ty41/CEN2grjtIk/RbePGd/XNw80G5oHrjPuc82PHtKK8bpi8udbST2msaV4ZGPLoiPj017+rBe1OXvb3nR1SWu5vcxIF/QFrtb0VT6vhe2f/Q2BP2t7eDgz7mqvfNz+87P2kP/Tzar/Na2/l7WLpXd+r24Eu6st/Wf8KbjH3x3+Vvn3+ra6xzb5n/CnVoCKehUurFUaiiJDQw/z8Cb/n/MnCylM6PiBlwgDZXLh9RfcMuHjNtsUOpGIHiakJq8jmPSRN6D4qGm5lqEYHi4QCI1GZKgs6zgTW9qRH3RzlHn+FKFrTmyHkh/bTc3dj7rVzJ2G+nTeRK1ulX/YjXvett+45+2ht0F62XYbpJevvanUPf7cxIzH3qKrWnuLrurnhmcbb5Kzhxn/b2/GN8+fO5nxpBtFTm+HNQnxv3+f226OjJP8nrfdnN6qrWDGPz+3hN17G8G9Nwj8uV1xHH/9K27+nFX0OKU8CeZJNyb/L+z3uTDEVBmJAAAAAElFTkSuQmCC',
  },
  LGK = {
    'Snow Kids': '⟦sk⟧', Shadows: '⟦sh⟧', 'Team Paradisia': '⟦pa⟧', Lightnings: '⟦lt⟧', Wambas: '⟦wa⟧', Rykers: '⟦ry⟧',
    Xenons: '⟦xe⟧', 'Tigres Rouges': '⟦ti⟧', Pirates: '⟦pi⟧', Elektras: '⟦el⟧', Cyclopes: '⟦cy⟧',
    'Vortex': '⟦kd⟧', Technodroids: '⟦te⟧', 'Comet': '⟦vg⟧',
  },
  LGU = {};
if (typeof LGX !== 'undefined') Object.assign(LGB, LGX);
// Transforme un logo codé en adresse d'image utilisable.
const lgU = (k) => {
  if (LGU[k]) return LGU[k];
  let u = 'data:image/png;base64,' + LGB[k];
  try {
    const b = atob(LGB[k]),
      a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    u = URL.createObjectURL(new Blob([a], { type: 'image/png' }));
  } catch (e) {}
  return (LGU[k] = u);
};
// ===== Écusson d'équipe créé dans l'éditeur =====
// Un écusson est un code texte ⟦~forme.motif.symbole.fond.motif.symbole⟧ (couleurs en hexadécimal sans « # »).
// Il est dessiné en image vectorielle puis affiché comme les logos des équipes.
const CR_SH = [
    ['Classic', 'M10 8H90V60Q90 100 50 114Q10 100 10 60Z'],
    ['Round', 'M4 60a46 46 0 1 0 92 0a46 46 0 1 0 -92 0Z'],
    ['Point', 'M10 10L50 2L90 10V65L50 114L10 65Z'],
    ['Hexagon', 'M50 4L92 28V82L50 116L8 82V28Z'],
    ['Diamond', 'M50 2L96 60L50 118L4 60Z'],
    ['Rounded', 'M18 8H82Q94 8 94 20V84Q94 112 50 114Q6 112 6 84V20Q6 8 18 8Z'],
    ['Arch', 'M8 116V45Q8 4 50 4Q92 4 92 45V116Z'],
    ['Pentagon', 'M50 4L94 36L78 112H22L6 36Z'],
  ],
  CR_PT = [
    ['Plain', ''],
    ['Band', '<rect x="38" y="0" width="24" height="120" fill="B"/>'],
    ['Half', '<rect x="50" y="0" width="60" height="120" fill="B"/>'],
    ['Diagonal', '<path d="M0 30L100 100V120H0Z" fill="B"/>'],
    ['Stripes', '<rect x="22" y="0" width="14" height="120" fill="B"/><rect x="64" y="0" width="14" height="120" fill="B"/>'],
    ['Chevron', '<path d="M0 40L50 76L100 40V64L50 100L0 64Z" fill="B"/>'],
    ['Belt', '<rect x="0" y="46" width="100" height="26" fill="B"/>'],
    ['Top', '<rect x="0" y="0" width="100" height="52" fill="B"/>'],
    ['Cross', '<rect x="40" y="0" width="20" height="120" fill="B"/><rect x="0" y="44" width="100" height="20" fill="B"/>'],
    ['Quarters', '<rect x="50" y="0" width="50" height="58" fill="B"/><rect x="0" y="58" width="50" height="62" fill="B"/>'],
  ],
  CR_SY = [
    ['Star', '<path d="M50 26L58 47L80 48L63 62L69 84L50 72L31 84L37 62L20 48L42 47Z"/>'],
    ['Lightning', '<path d="M56 24L34 64H49L43 96L68 54H53Z"/>'],
    ['Ball', '<circle cx="50" cy="60" r="28" fill="none" stroke-width="6"/><path d="M50 46L62 55L57 69H43L38 55Z"/>'],
    ['Flame', '<path d="M50 22C56 40 74 48 70 70C68 90 32 90 30 68C30 56 40 52 40 40C46 46 48 40 50 22Z"/>'],
    ['Crown', '<path d="M27 82L23 44L40 60L50 34L60 60L77 44L73 82Z"/>'],
    ['Snowflake', '<path d="M50 26V94M21 43L79 77M21 77L79 43" fill="none" stroke-width="7" stroke-linecap="round"/>'],
    ['Moon', '<path d="M60 28A28 28 0 1 0 60 92A22 22 0 1 1 60 28Z"/>'],
    ['Sun', '<circle cx="50" cy="60" r="15"/><path d="M50 24V34M50 86V96M14 60H24M76 60H86M25 35L32 42M68 78L75 85M75 35L68 42M32 78L25 85" fill="none" stroke-width="6" stroke-linecap="round"/>'],
    ['Gem', '<path d="M50 28L74 52L50 92L26 52Z"/>'],
    ['Heart', '<path d="M50 88C18 64 22 34 40 34C46 34 50 40 50 45C50 40 54 34 60 34C78 34 82 64 50 88Z"/>'],
    ['Target', '<circle cx="50" cy="60" r="28" fill="none" stroke-width="7"/><circle cx="50" cy="60" r="10"/>'],
    ['Cross', '<path d="M42 28H58V50H80V68H58V92H42V68H20V50H42Z"/>'],
    ['Triangle', '<path d="M50 28L78 84H22Z"/>'],
    ['Waves', '<path d="M22 50Q36 38 50 50T78 50M22 66Q36 54 50 66T78 66M22 82Q36 70 50 82T78 82" fill="none" stroke-width="6" stroke-linecap="round"/>'],
    ['Planet', '<circle cx="50" cy="60" r="17"/><ellipse cx="50" cy="60" rx="32" ry="9" fill="none" stroke-width="5" transform="rotate(-22 50 60)"/>'],
    ['Claws', '<path d="M30 30L42 30L52 92L40 92ZM46 30L58 30L68 92L56 92ZM62 30L74 30L84 92L72 92Z"/>'],
    ['Eye', '<path d="M18 60Q50 28 82 60Q50 92 18 60Z"/><circle cx="50" cy="60" r="9" fill="B"/>'],
    ['Arrow', '<path d="M50 26L76 56H60V92H40V56H24Z"/>'],
    ['Comet', '<circle cx="64" cy="48" r="14"/><path d="M54 56L22 92L66 62Z M50 44L16 70L56 52Z"/>'],
    ['None', ''],
  ],
  CR_DEF = { s: 0, p: 1, y: 0, a: 'e5484d', b: 'ffd24a', c: 'ffffff' },
  crHex = (v, d) => (/^[0-9a-f]{6}$/i.test(String(v || '').replace('#', '')) ? String(v).replace('#', '').toLowerCase() : d);
// Lit un code d'écusson (retourne null si ce n'est pas un écusson).
function crParse(e) {
  const m = /^⟦~([0-9]+)\.([0-9]+)\.([0-9]+)\.([0-9a-f]{6})\.([0-9a-f]{6})\.([0-9a-f]{6})⟧$/.exec(e || '');
  return m ? { s: +m[1], p: +m[2], y: +m[3], a: m[4], b: m[5], c: m[6] } : null;
}
// Fabrique le code texte d'un écusson.
const crCode = (c) => `⟦~${c.s}.${c.p}.${c.y}.${crHex(c.a, 'e5484d')}.${crHex(c.b, 'ffd24a')}.${crHex(c.c, 'ffffff')}⟧`;
// Dessine un écusson en image vectorielle.
function crSvg(c) {
  const sh = CR_SH[c.s % CR_SH.length][1],
    pt = CR_PT[c.p % CR_PT.length][1].split('B').join('#' + c.b),
    sy = CR_SY[c.y % CR_SY.length][1]
      .split('fill="B"')
      .join('fill="#' + c.a + '"')
      .split('fill="none" stroke-width=')
      .join('fill="none" stroke="#' + c.c + '" stroke-width='),
    id = 'k' + c.s + c.p;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><defs><clipPath id="${id}"><path d="${sh}"/></clipPath></defs><path d="${sh}" fill="#${c.a}"/><g clip-path="url(#${id})">${pt}</g><path d="${sh}" fill="none" stroke="#0b0b1a" stroke-width="6" stroke-linejoin="round"/><path d="${sh}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" transform="translate(50 60) scale(.93) translate(-50 -60)"/><g fill="#${c.c}" stroke="#0b0b1a" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke" transform="translate(50 60) scale(1.05) translate(-50 -60)">${sy}</g></svg>`;
}
// Image (data:) d'un écusson, gardée en mémoire.
const CRU = {};
const crU = (code) => {
  const c = crParse(code);
  if (!c) return '';
  return CRU[code] || (CRU[code] = 'data:image/svg+xml;utf8,' + encodeURIComponent(crSvg(c)));
};
// État de l'écusson dans l'éditeur d'équipe.
const crCur = (q) => crParse(q.e) || q.cr || (q.cr = Object.assign({}, CR_DEF, { a: crHex(q.c1, CR_DEF.a), b: crHex(q.c2, CR_DEF.b) }));
// Recopie l'écusson dans le champ caché pour que l'éditeur le garde au prochain affichage.
function crSync(q) {
  const h = document.getElementById('ee');
  if (h) h.value = q.e;
}
// Change un réglage de l'écusson (forme, motif, symbole ou couleur).
function crSet(k, v) {
  snap();
  const q = V.fv,
    c = Object.assign({}, crCur(q));
  c[k] = k == 'a' || k == 'b' || k == 'c' ? crHex(v, c[k]) : +v;
  q.cr = c;
  q.e = crCode(c);
  crSync(q);
  render();
}
// Tire un écusson au hasard (avec les couleurs de l'équipe).
function crRnd() {
  snap();
  const q = V.fv,
    c = Object.assign({}, crCur(q)),
    r = (n) => (Math.random() * n) | 0;
  c.s = r(CR_SH.length);
  c.p = r(CR_PT.length);
  c.y = r(CR_SY.length - 1);
  q.cr = c;
  q.e = crCode(c);
  crSync(q);
  render();
}
// Reprend les couleurs principale et secondaire de l'équipe pour l'écusson.
function crTeam() {
  snap();
  const q = V.fv,
    c = Object.assign({}, crCur(q), { a: crHex(q.c1, 'e5484d'), b: crHex(q.c2, 'ffd24a') });
  q.cr = c;
  q.e = crCode(c);
  crSync(q);
  render();
}
// Applique un modèle (forme, motif, symbole) en gardant les couleurs.
function crMod(s, p, y) {
  snap();
  const q = V.fv,
    c = Object.assign({}, crCur(q), { s, p, y });
  q.cr = c;
  q.e = crCode(c);
  crSync(q);
  render();
}
// Modèles prêts à l'emploi (forme, motif, symbole).
const CR_MOD = [[0,1,0],[1,0,2],[2,3,1],[3,6,3],[4,0,8],[5,4,4],[6,2,6],[7,5,0],[0,8,11],[1,9,14],[2,7,12],[3,0,15]];
// Panneau de l'éditeur d'écusson.
function crEd(q) {
  const c = crCur(q),
    im = (x, n) => `<img class="crim" alt="${n || ''}" src="${crU(crCode(x))}">`,
    sw = (k, l) => `<label>${l} <input type="color" value="#${c[k]}" onchange="crSet('${k}',this.value)" style="width:46px;height:34px;padding:2px"></label>`,
    legacy = q.e && !crParse(q.e) ? `<div class="mu" style="margin-top:6px">Current emblem: ${q.e}. Choose a template to replace it with a crest.</div>` : '';
  return `<div class="crw"><div class="crv"><div class="crbig">${crParse(q.e) ? im(c) : `<span class="crem">${q.e || '🏟️'}</span>`}</div><button type="button" onclick="crRnd()">Random</button><button type="button" onclick="crTeam()" title="Use the team's colours">Team colours</button></div><div class="crc"><div class="mu">Templates</div><div class="crg">${CR_MOD.map(([s, p, y]) => `<button type="button" class="crb${c.s == s && c.p == p && c.y == y && crParse(q.e) ? ' on' : ''}" onclick="crMod(${s},${p},${y})">${im(Object.assign({}, c, { s, p, y }))}</button>`).join('')}</div><div class="mu">Shape</div><div class="crg">${CR_SH.map((x, i) => `<button type="button" class="crb${c.s == i ? ' on' : ''}" title="${x[0]}" onclick="crSet('s',${i})">${im(Object.assign({}, c, { s: i }), x[0])}</button>`).join('')}</div><div class="mu">Pattern</div><div class="crg">${CR_PT.map((x, i) => `<button type="button" class="crb${c.p == i ? ' on' : ''}" title="${x[0]}" onclick="crSet('p',${i})">${im(Object.assign({}, c, { p: i }), x[0])}</button>`).join('')}</div><div class="mu">Symbol</div><div class="crg">${CR_SY.map((x, i) => `<button type="button" class="crb${c.y == i ? ' on' : ''}" title="${x[0]}" onclick="crSet('y',${i})">${im(Object.assign({}, c, { y: i }), x[0])}</button>`).join('')}</div><div class="ctl" style="margin-top:8px">${sw('a', 'Background')}${sw('b', 'Pattern')}${sw('c', 'Symbol')}</div>${legacy}</div></div>`;
}
// Remplace les codes ⟦xx⟧ du texte par le logo correspondant (et les codes ⟦~…⟧ par l'écusson créé).
const lgR = (v) =>
  v
    .replace(/⟦~[0-9a-f.]+⟧/g, (m) => `<img class="tlg" alt="" src="${crU(m)}">`)
    .replace(/⟦([a-z]{2})⟧/g, (m, k) => `<img class="tlg" alt="" src="${lgU(k)}">`);
// Applique les logos aux équipes concernées.
function lgSync() {
  if (!S) return;
  [S.teams, S.alt && S.alt.teams].forEach((a) =>
    (a || []).forEach((t) => {
      if (LGK[t.name] && t.em != LGK[t.name]) t.em = LGK[t.name];
    }),
  );
}

// Contenu caché : données.
const MKD = JSON.parse(
  decodeURIComponent(
    escape(
      atob(
        'eyJuIjogIkZDIE1vdWtpciIsICJlbSI6ICLwn4y/IiwgIm5lIjogIvCfjI0iLCAibCI6IDE0LCAicGFsIjogWyIjMTQxNDFhIiwgIiNkMWFhMWEiXSwgImFjIjogIiNlMmJiMjAiLCAibmF0IjogIlRlcnJlIiwgImIiOiAiS3Jvc2UiLCAicm8iOiBbWyJTdXVuYSIsICJNSUQiLCA4NSwgNzUsIDMyXSwgWyJEamlicmlsIiwgIkFUVCIsIDY5LCA2NSwgMjJdLCBbIkNvbW9yaWVuIiwgIk1JRCIsIDcyLCA2NSwgMjddLCBbIkRpcmRpciIsICJBVFQiLCA5MCwgNzUsIDMzXSwgWyJUaWxlIiwgIkRFRiIsIDcwLCA2OSwgMjVdLCBbIk9zbW9vbmQiLCAiREVGIiwgNzUsIDcwLCAyOV0sIFsiWGVuYXZhcml1cyIsICJERUYiLCA2OCwgNzIsIDI0XSwgWyJKb2hhbmltYXRldXIiLCAiR0siLCA3NiwgNjUsIDI2XSwgWyJTdGlsbGZsb28iLCAiTUlEIiwgNjUsIDYwLCAyMV0sIFsiQXJzaGFybyIsICJBVFQiLCA3NiwgNzAsIDIyXSwgWyJUY2hhdMOpbWFuw6kiLCAiR0siLCA4MCwgNzAsIDI2XSwgWyJBYWxlZXNzIiwgIkFUVCIsIDc4LCA3MCwgMjZdLCBbIkdhcnJ5QXVMYWl0IiwgIk1JRCIsIDgxLCA2OSwgMjldLCBbIkRhbXNpdG8iLCAiREVGIiwgNzgsIDY1LCAyOF0sIFsiQXRow6luYSIsICJBVFQiLCA3NSwgNjAsIDI0XSwgWyJBbGxlcmxhIiwgIkRFRiIsIDcyLCA3MCwgMjVdLCBbIk5vclZpY2siLCAiTUlEIiwgNzcsIDY4LCAyNl0sIFsiSmVlaXdhYSIsICJNSUQiLCA3MywgNjcsIDIzXSwgWyJCYXJkamkiLCAiTUlEIiwgNzYsIDc1LCAzMV0sIFsiQ2xhcmVuY2UiLCAiR0siLCA4MCwgNzksIDI3XSwgWyJUaGlieiIsICJERUYiLCA3NSwgNjUsIDIzXSwgWyJZdXN1IiwgIk1JRCIsIDg4LCA3MiwgMzBdLCBbIktyb3NlIiwgIkRFRiIsIDgwLCA3MCwgMjZdXX0=',
      ),
    ),
  ),
);
LGK[MKD.n] = '⟦mk⟧';
MKD.em = '⟦mk⟧';
// Contenu caché : indique si c'est débloqué.
const mkU = () => {
  try {
    return localStorage.getItem('gm_mk') == '1';
  } catch (e) {
    return false;
  }
};
// Contenu caché.
const mkRos = () =>
  MKD.ro.map(([n, p, o, f, age]) => ({ n, p, o, e: 100, f, g: 0, og: MKD.nat, age, pr: 1 }));
// Contenu caché.
function mkReg() {
  FX[MKD.n] = BR.aura;
  FX[MKD.nat] = BR.aura;
  PAL[MKD.n] = PAL[MKD.nat] = MKD.pal;
  ACC[MKD.n] = ACC[MKD.nat] = MKD.ac;
  PL[MKD.n] = MKD.nat;
  if (!X[MKD.n]) X[MKD.n] = mkRos();
}
// Contenu caché.
function mkHas(n) {
  return !!S && [S.teams, S.alt && S.alt.teams].some((a) => a && a.some((t) => t.name == n));
}
// Contenu caché.
function mkSync() {
  mkReg();
  const wl = !!V.mkp || mkHas(MKD.n),
    wt = !!V.mkp || mkHas(MKD.nat) || (!S && mkU()),
    il = TL.findIndex((x) => x[0] == MKD.n),
    it = TN.findIndex((x) => x[0] == MKD.nat);
  if (wl && il < 0) TL.push([MKD.n, MKD.l, MKD.em]);
  else if (!wl && il >= 0) TL.splice(il, 1);
  if (wt && it < 0) TN.push([MKD.nat, MKD.l, MKD.ne]);
  else if (!wt && it >= 0) TN.splice(it, 1);
  useT();
}
// Contenu caché : arrivée du club après le prêt.
function mkJoinLn(k) {
  const u = me(),
    kp = u.sq.find((p) => p.n == MKD.b && p.ln && p.ln.own == -1) || k.back || mkRos().find((p) => p.n == MKD.b);
  if (u.sq.includes(kp)) rmP(u, kp);
  delete kp.ln;
  kp.e = 100;
  kp.og = MKD.nat;
  const t = { name: MKD.n, em: MKD.em, sq: mkRos().filter((p) => p.n != MKD.b).concat([kp]), form: '2-3-1', m: 1, lu: [], pts: 0, pl: 0, gf: 0, ga: 0, w: 0, d: 0, l: 0 };
  autoLU(t);
  S.teams.push(t);
  k.in = S.season + 1;
  delete k.back;
  try {
    localStorage.setItem('gm_mk', '1');
  } catch (e) {}
  mkSync();
  mail(
    'Message from ' + MKD.n,
    'Manager,\n\nThank you for welcoming ' + MKD.b + ' for the length of his loan. ' + MKD.n + ' joins the Galactik League this season, and ' + MKD.b + ' is back with us.\n\nWe will meet again on the pitch.',
  );
  S.mail[0].f = { n: 'Management of ' + MKD.n, e: 'direction@' + slug(MKD.n) + '.gal', i: MKD.em, k: MKD.pal[1] };
}
// Contenu caché.
function mkJoin() {
  const k = S.mk;
  if (!k || k.in || S.ctx == 'C' || S.teams.some((t) => t.name == MKD.n)) return;
  if (k.ln) return mkJoinLn(k);
  const t = {
      name: MKD.n,
      em: MKD.em,
      sq: mkRos().filter((p) => p.n != MKD.b),
      form: '2-3-1',
      m: 1,
      lu: [],
      pts: 0,
      pl: 0,
      gf: 0,
      ga: 0,
      w: 0,
      d: 0,
      l: 0,
    },
    u = me(),
    kp = u.sq.find((p) => p.n == MKD.b);
  let g = 0;
  if (kp) {
    g = Math.round(k.pp * 2.5);
    rmP(u, kp);
    delete kp.nz;
    kp.e = 100;
    kp.og = MKD.nat;
    t.sq.push(kp);
  } else t.sq.push(mkRos().find((p) => p.n == MKD.b));
  autoLU(t);
  S.teams.push(t);
  k.in = S.season + 1;
  try {
    localStorage.setItem('gm_mk', '1');
  } catch (e) {}
  mkSync();
  if (g) {
    S.cash += g;
    S.fn['Transfers'] = (S.fn['Transfers'] || 0) + g;
    S.tx.unshift([S.md + 1, 'Transfers', g]);
  }
  mail(
    kp ? 'Buy-back offer: ' + MKD.b : 'Message from ' + MKD.n,
    kp
      ? 'Manager,\n\n' +
          MKD.n +
          ' joins the Galactik League this season. We have learned that you signed ' +
          MKD.b +
          ': he belongs to us, and we are taking him back.\n\nOur offer is not negotiable: ' +
          money(g) +
          ', i.e. 2.5 times the ' +
          money(k.pp) +
          ' you paid. The sum is already in the club\'s account and ' +
          MKD.b +
          ' has joined our squad.\n\nWe will meet again on the pitch.'
      : 'Manager,\n\n' +
          MKD.n +
          ' joins the Galactik League this season. We were looking for ' +
          MKD.b +
          ', but he has already left your club: we have made other arrangements.\n\nWe will meet again on the pitch.',
  );
  S.mail[0].f = {
    n: 'Management of ' + MKD.n,
    e: 'direction@' + slug(MKD.n) + '.gal',
    i: MKD.em,
    k: MKD.pal[1],
  };
}


// ======================================================================
// MARCHÉ DES TRANSFERTS, STAFF ET PRÊTS
// ======================================================================
// Génère une nouvelle liste de joueurs disponibles sur le marché (noms inventés, notes, prix).
function mkt() {
  const U = new Set((S ? S.teams : []).flatMap((t) => t.sq.map((p) => p.n))),
    r = Math.random,
    A = ['Kael', 'Nyra', 'Zane', 'Orin', 'Juno', 'Rex', 'Mira', 'Tovi'],
    B = ['Voss', 'Korr', 'Nyx', 'Reyes', 'Storm', 'Fenn', 'Kell', 'Doyle'];
  const L = Array.from({ length: 8 }, () => ({
      n: uname(U, A, B),
      p: POS[(r() * 4) | 0],
      o: (55 + r() * 25 + skV('f2') + mgb('mk')) | 0,
      e: 100,
      f: (30 + r() * 60) | 0,
      g: 0,
      og: S && S.ctx == 'C' && S.teams[S.t] ? S.teams[S.t].name : S && S.ctx != 'C' && S.teams && S.teams[S.t] && r() < 0.2 ? S.teams[S.t].name : T[(r() * T.length) | 0][0],
    })).map((p) => Object.assign(p, nomNG(planet(p.og || ''), U))), // noms selon la planète d'origine
    used = new Set(),
    put = (pool, pr) => {
      const fr = pool.filter((x) => !U.has(x[0]));
      if (!fr.length) return;
      const x = fr[(r() * fr.length) | 0];
      let i;
      do i = (r() * L.length) | 0;
      while (used.has(i));
      used.add(i);
      U.add(x[0]);
      const q = {
        n: x[0],
        p: x[1],
        o: x[2] + skV('f2'),
        e: 100,
        f: x[4] || (75 + r() * 20) | 0,
        g: 0,
        c: 1,
        rare: 1,
        og: x[3],
      };
      if (x[5]) {
        q.age = x[5].a;
        q.pt = x[5].pt;
        q.ct = 3;
        q.mp = 0;
        if (x[5].fic) q.c = 0;
      }
      if (pr) q.pr = 1;
      L[i] = q;
    };
  if (r() < 0.3) put(RARE, 0);
  if (r() < 0.1) put(PRISM, 1);
  return L;
}
// Page « Transferts » de la League : marché, staff, coachs, prêts.
// Sous-onglet de la page Transferts.
// Depuis l'aperçu : ouvre l'onglet Recherche déjà filtré sur ce joueur.
function mkRcFresh() {
  V.mkf = MKF0();
  mtTab('rc');
}
function mtGoP(n) {
  V.mkf = MKF0();
  V.mkf.q = n;
  mtTab('rc');
}
function mtTab(k) {
  V.mt = k;
  render();
}
// Ajoute / retire un joueur de la liste des convoités (par nom).
function wlN(n) {
  S.wl = S.wl || [];
  const k = S.wl.indexOf(n);
  if (k >= 0) S.wl.splice(k, 1);
  else S.wl.push(n);
  save();
  if (V.mt == 'rc') mkRef(true);
  else render();
}
// Retire un joueur de la liste des convoités (par position dans la liste).
function wlD(j) {
  (S.wl = S.wl || []).splice(j, 1);
  save();
  render();
}
// ===== MARCHÉ façon FOOTBALL MANAGER : tous les joueurs disponibles à cette saison =====
// Équipe (hors la vôtre) qui possède ce joueur, ou null (agent libre / introuvable).
function plOwner(n) {
  return S.teams.find((t) => t !== me() && (t.sq || []).some((p) => p.n == n)) || null;
}
// Joueur offert à l'achat (club adverse ou agent libre), ou undefined.
function plFindS(n) {
  const t = plOwner(n);
  return (t && t.sq.find((p) => p.n == n)) || (S.mkt || []).find((p) => p.n == n);
}
// Idem, avec repli sur le joueur d'une négociation (offres déjà déposées).
const plFind = (n) => plFindS(n) || ((S.no || []).find((q) => q.n == n) || {}).p;
const mkEsc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// Liste de tous les joueurs achetables : clubs de la Ligue (les équipes arrivées plus tard n'y sont qu'à partir de leur saison) et agents libres.
function mkPool() {
  const out = [],
    seen = new Set(),
    mk = mkU(),
    hid = new Set(MKD.ro.map((x) => x[0]));
  try {
    S.teams.forEach((t) => {
      if (t === me() || (!mk && t.name == MKD.n)) return;
      (t.sq || []).forEach((p) => {
        if (!p || !p.n || seen.has(p.n) || (!mk && hid.has(p.n))) return;
        seen.add(p.n);
        try {
          ensure(p);
        } catch (e) {}
        out.push([p, t.name]);
      });
    });
    (S.mkt || []).forEach((p) => {
      if (p && p.n && !seen.has(p.n)) {
        seen.add(p.n);
        try {
          ensure(p);
        } catch (e) {}
        out.push([p, 'Free agent']);
      }
    });
  } catch (e) {}
  return out;
}
// Nom du Fluide d'un joueur.
function plFlu(p) {
  const k = fluK(p);
  if (k == 'multi') return 'Multiflux';
  if (k == 'none') return 'None';
  const f = typeof fxOf == 'function' ? fxOf(p.og || '') : null;
  return (f && f.n) || 'None';
}
const MKF0 = () => ({ q: '', c: '', fl: '', pl: '', p: '', mn: 0, mx: 100, s: 'o', d: 1 });
// Joueurs filtrés et triés.
function mkRes() {
  const f = V.mkf || (V.mkf = MKF0()),
    q = f.q.trim().toLowerCase(),
    me0 = me().name;
  const A = mkPool().filter(
    ([p, c]) =>
      (!q || p.n.toLowerCase().includes(q)) &&
      (!f.p || p.p == f.p) &&
      (!f.c || c == f.c) &&
      (!f.pl || planet(p.og || c) == f.pl) &&
      (!f.fl || plFlu(p) == f.fl) &&
      p.o >= (f.mn || 0) &&
      p.o <= (f.mx || 100),
  );
  const PO = { GK: 0, DEF: 1, MID: 2, ATT: 3 },
    key = {
      po: ([p]) => PO[p.p],
      n: ([p]) => p.n,
      cl: ([, c]) => c,
      pf: ([p, c]) => planet(p.og || c) + ' ' + plFlu(p),
      cp: ([p]) => compat(p, me0),
      o: ([p]) => p.o,
      v: ([p]) => price(p),
      a: ([p]) => p.age || 99,
      p: ([p]) => potOf(p),
    }[f.s] || (([p]) => p.o),
    dir = f.d == -1 ? -1 : 1;
  A.sort((a, b) => {
    const x = key(a),
      y = key(b),
      r = typeof x == 'string' ? x.localeCompare(y) : x - y;
    return (r || b[0].o - a[0].o || a[0].n.localeCompare(b[0].n)) * (r ? dir : 1);
  });
  return A;
}
// Lignes de la liste (par paquets de 60 au fil du défilement).
function mkRows(A) {
  const wl = S.wl || [],
    lim = V.mlim || 60,
    act = new Set((S.no || []).filter(NEGACT).map((x) => x.n)),
    col = (x) => ({ GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' })[x] || '#888';
  return (
    A.slice(0, lim)
      .map(([p, c]) => {
        const cp = compat(p, me().name),
          n = mkEsc(p.n).replace(/'/g, '&#39;');
        return `<div class="mkr" data-n="${mkEsc(p.n)}" onclick="prof('nm',this.dataset.n)"><b class="mkp" style="color:${col(p.p)}">${p.p}</b><span class="mkn"><b>${p.c ? '★ ' : ''}${p.n}</b><small>${p.age || '—'} yrs</small></span><span class="mkc">${c}</span><span class="mkl2">${planet(p.og || c)}<small>${plFlu(p)}</small></span><span class="mkx ${cp >= 70 ? 'g' : cp >= 40 ? 'o' : 'r'}">${cp} %</span><span class="fvr ${p.o >= 70 ? 'g' : p.o >= 50 ? 'o' : 'r'}">${p.o}</span><b class="mkv" title="${mkEsc(prTip(p))}">${money(price(p))}</b><span class="mka"><button class="mtw ${wl.includes(p.n) ? 'on' : ''}" title="Follow" onclick="event.stopPropagation();wlN(this.closest('.mkr').dataset.n)"><svg class="ic" aria-hidden="true"><use href="#i-star"/></svg></button><button class="p" onclick="event.stopPropagation();ofOpenN(this.closest('.mkr').dataset.n)">${act.has(p.n) ? 'Offer pending' : 'Offer'}</button></span></div>`;
      })
      .join('') || '<div class="mu" style="padding:10px">No player matches this search.</div>'
  );
}
// Détail du prix (infobulle) : valeur de base, performances et statistiques.
function prTip(p) {
  const i = priceInfo(p),
    pc = (x) => (x >= 0 ? '+' : '') + Math.round(x * 100) + ' %';
  return `Base value ${i.b} · performance ${pc(i.fp)} · statistics ${pc(i.fs)}`;
}
// Texte du compteur de résultats.
const mkCnt = (A) => `${A.length} player${A.length > 1 ? 's' : ''} · ${Math.min(A.length, V.mlim || 60)} shown`;
// Actualise la liste sans toucher aux filtres (le champ de recherche garde le focus).
function mkRef(keepScroll) {
  const e = document.getElementById('mkl'),
    c = document.getElementById('mkc');
  if (!e) return;
  const A = mkRes(),
    y = e.scrollTop;
  e.innerHTML = mkRows(A);
  if (c) c.textContent = mkCnt(A);
  e.scrollTop = keepScroll ? y : 0;
}
// Modifie un filtre.
function mkF(k, v) {
  const f = V.mkf || (V.mkf = MKF0());
  f[k] = typeof f[k] == 'number' ? +v : v;
  if (k == 's') {
    f.d = ['po', 'n', 'cl', 'pf', 'a'].includes(v) ? 1 : -1;
    const e = document.getElementById('mkhd');
    if (e) e.innerHTML = mkHd();
  }
  V.mlim = 60;
  mkRef();
}
// Remet tous les filtres à zéro.
function mkReset() {
  V.mkf = MKF0();
  V.mlim = 60;
  render();
}
// Charge la suite de la liste quand on arrive en bas.
function mkScroll(e) {
  if (e.scrollTop + e.clientHeight >= e.scrollHeight - 80 && (V.mlim || 60) < mkRes().length) {
    V.mlim = (V.mlim || 60) + 60;
    mkRef(true);
  }
}
// En-têtes cliquables : un clic trie, un second clic inverse l'ordre.
function mkHd() {
  const f = V.mkf || MKF0(),
    h = (k, l, c) => `<span class="mks${f.s == k ? ' on' : ''}${c ? ' ' + c : ''}" role="button" tabindex="0" title="Sort by ${l.toLowerCase()}" onclick="mkSort('${k}')">${l}${f.s == k ? (f.d == -1 ? ' ▼' : ' ▲') : ''}</span>`;
  return h('po', 'Position') + h('n', 'Player') + h('cl', 'Squad', 'mkc') + h('pf', 'Planet · Flux', 'mkl2') + h('cp', 'Compat.') + h('o', 'Rtg') + h('v', 'Price') + '<span></span>';
}
// Trie par une colonne : texte croissant (A→Z) d'abord, nombres décroissants (les plus forts d'abord) ; second clic = ordre inverse.
function mkSort(k) {
  const f = V.mkf || (V.mkf = MKF0());
  if (f.s == k) f.d = f.d == -1 ? 1 : -1;
  else {
    f.s = k;
    f.d = ['po', 'n', 'cl', 'pf'].includes(k) ? 1 : -1;
  }
  V.mlim = 60;
  const e = document.getElementById('mkhd');
  if (e) e.innerHTML = mkHd();
  mkRef();
}
// Onglet « Recherche » : tous les joueurs disponibles, avec recherche et filtres.
function mkSearch() {
  const f = V.mkf || (V.mkf = MKF0()),
    P = mkPool(),
    A = mkRes(),
    uniq = (fn) => [...new Set(P.map(fn))].sort((a, b) => a.localeCompare(b)),
    sel = (k, L, v) => `<select onchange="mkF('${k}',this.value)">${L.map(([x, l]) => `<option value="${mkEsc(x)}" ${v == x ? 'selected' : ''}>${l}</option>`).join('')}</select>`,
    lv = [0, 40, 50, 60, 70, 80, 90];
  return `<div class="card"><b>Transfer market</b>${hp('mks')}<div class="mu" style="margin:4px 0 8px">Every player available this season. Tap a player to see his profile, or “Offer” to negotiate with his club.</div><div class="ctl mkfl"><input placeholder="Player name" value="${mkEsc(f.q)}" oninput="mkF('q',this.value)" style="width:150px">${sel('c', [['', 'All teams'], ...uniq(([, c]) => c).map((x) => [x, x])], f.c)}${sel('fl', [['', 'All Fluxes'], ...uniq(([p]) => plFlu(p)).map((x) => [x, x])], f.fl)}${sel('pl', [['', 'All planets'], ...uniq(([p, c]) => planet(p.og || c)).map((x) => [x, x])], f.pl)}${sel('p', [['', 'All positions'], ['GK', 'Goalkeepers'], ['DEF', 'Defenders'], ['MID', 'Midfielders'], ['ATT', 'Forwards']], f.p)}${sel('mn', lv.map((x) => [x, x ? 'Min. rating ' + x : 'Min. rating']), f.mn)}${sel('mx', lv.slice(1).concat([100]).map((x) => [x, x == 100 ? 'Max. rating' : 'Max. rating ' + x]), f.mx)}${sel('s', [['o', 'Sort: Rating'], ['p', 'Sort: Potential'], ['v', 'Sort: Price'], ['a', 'Sort: Age'], ['cp', 'Sort: Compatibility'], ['n', 'Sort: Name'], ['po', 'Sort: Position'], ['cl', 'Sort: Team'], ['pf', 'Sort: Planet']], f.s)}<button onclick="mkReset()">Reset</button></div><div class="mu" id="mkc" style="margin:6px 0">${mkCnt(A)}</div><div class="mkh" id="mkhd">${mkHd()}</div><div id="mkl" class="mkl" onscroll="mkScroll(this)">${mkRows(A)}</div></div>`;
}
// Page Transferts : aperçu, recherche, prêts, convoités, staff.
function mktViewL() {
  const t = me(),
    k = V.mt || 'ap',
    wl = S.wl || [],
    col = (q) => ({ GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' })[q] || '#888',
    chip = (r) => `<span class="fvr ${r >= 70 ? 'g' : r >= 50 ? 'o' : 'r'}">${r}</span>`,
    L = (S.tl || []).filter((x) => x.s == S.season),
    kk = (q) => L.filter((x) => x.k == q),
    sm = (A) => A.reduce((a, x) => a + x.a, 0),
    lns = L.filter((x) => x.k == 'lin' || x.k == 'lout'),
    LT = (S.lt || []).filter((x) => x.s == S.season),
    spent = sm(kk('in')) + sm(kk('lin')),
    gain = sm(kk('out')) + sm(kk('lout')),
    top = L.slice().sort((a, b) => b.a - a.a)[0],
    star = (n) => {
      const on = wl.includes(n);
      return `<button class="mtw ${on ? 'on' : ''}" data-n="${mkEsc(n)}" title="${on ? 'Remove from targets' : 'Add to targets'}" onclick="event.stopPropagation();wlN(this.dataset.n)"><svg class="ic" aria-hidden="true"><use href="#i-star"/></svg></button>`;
    },
    PO = mkPool(),
    log = (A, ti, tag, hk) =>
      `<div class="card fvc"><div class="fvh"><b>${ti}</b>${hk ? hp(hk) : ''}<span class="mu">${A.length}</span></div><div class="fvth"><span>Player</span><span>Rating</span><span>Club</span><span>Amount</span><span>Date</span></div><div class="fvtb">${
        A.map(
          (x) =>
            `<div class="fvtr"><span class="fvj">${tag ? `<em class="fvg2 ${x.k == 'lin' ? 'i' : 'o'}">${x.k == 'lin' ? 'In' : 'Out'}</em>` : ''}${x.n}</span>${chip(x.r)}<span class="fvcl">${x.c}</span><b style="color:${x.k == 'in' || x.k == 'lin' ? '#d33' : 'var(--ok)'}">${x.k == 'in' || x.k == 'lin' ? '−' : '+'}${x.a}</b><span class="mu">${fmtDay(x.d)}</span></div>`,
        ).join('') || '<div class="mu" style="padding:8px 2px">No movement this season.</div>'
      }</div><div class="fvft"><span>Total</span><b>${sm(A)}</b></div></div>`,
    kpi = (l, v) => `<div class="fvk"><small>${l}</small><b>${v}</b></div>`,
    tb = [['ap', 'Overview'], ['rc', 'Search'], ['of', 'Offers (' + (S.no || []).filter(NEGACT).length + ')'], ['sv', 'Sale' + (slCnt() ? ' <span class="svd">' + slCnt() + '</span>' : '')], ['pr', 'Loans'], ['cv', 'Targets (' + wl.length + ')'], ['st', 'Staff']],
    head = `<div class="fvw"><div class="fvk6 mtk">${kpi('Budget', money(S.cash))}${kpi('Squad', sqN(t) + '/15' + (rvN(t) ? ' +' + rvN(t) + ' res.' : ''))}${kpi('Available players', PO.length)}${kpi('Pending offers', (S.no || []).filter(NEGACT).length)}</div><div class="tvt mtt">${tb.map(([q, l]) => `<button class="${k == q ? 'on' : ''}" onclick="mtTab('${q}')">${l}</button>`).join('')}</div>`;
  let body = '';
  if (k == 'ap') {
    const best = PO.slice()
        .sort((a, b) => b[0].o - a[0].o)
        .slice(0, 8),
      wr = wl
        .map((n, j) => {
          const p = plFindS(n);
          return `<div class="mtr mtb" onclick="mtTab('cv')"><b class="mtp" style="color:${p ? col(p.p) : '#888'}">${p ? p.p : '—'}</b><span class="fvj">${n}</span>${p ? chip(p.o) : '<span class="mu">—</span>'}<span class="mu">${p ? price(p) : 'Unavailable'}</span></div>`;
        })
        .join('');
    body = `<div class="fvg2c"><div class="card fvc fvgo" onclick="if(!event.target.closest('.hp'))mkRcFresh()"><div class="fvh"><b>Best available players</b>${hp('mt1')}<span class="mu">${PO.length} players</span></div><div class="mth"><span>Position</span><span>Player</span><span>Rating</span><span>Origin</span><span>Price</span><span></span></div><div class="fvtb" style="max-height:340px">${best
      .map(
        ([p, c]) =>
          `<div class="mtr mtb" data-n="${mkEsc(p.n)}" onclick="mtGoP(this.dataset.n)"><b class="mtp" style="color:${col(p.p)}">${p.p}</b><span class="fvj">${p.n}</span>${chip(p.o)}<span class="fvcl">${c}</span><b>${money(price(p))}</b>${star(p.n)}</div>`,
      )
      .join('')}</div><div class="ctl" style="margin-top:8px"><button class="p" onclick="mtTab('rc')">Open the search</button></div></div>
    <div class="card fvc fvgo" onclick="if(!event.target.closest('.hp'))mtTab('cv')"><div class="fvh"><b>Targeted players</b><span class="mu">${wl.length}</span></div><div class="fvtb" style="max-height:300px">${wr || '<div class="mu" style="padding:8px 2px">Tap a player\'s star to follow him here.</div>'}</div><div class="ctl" style="margin-top:8px"><button class="p" onclick="mtTab('cv')">Target list</button></div></div></div>
    <div class="card fvc" style="margin-top:10px"><div class="fvh"><b>League transfers</b>${hp('mt2')}<span class="mu">${LT.length}</span></div><div class="mth mtl"><span>Position</span><span>Player</span><span>Rating</span><span>From</span><span>To</span><span>Amount</span><span>Date</span></div><div class="fvtb" style="max-height:260px">${
      LT.slice(0, 12)
        .map(
          (x) =>
            `<div class="mtr mtl"><b class="mtp" style="color:${col(x.p)}">${x.p}</b><span class="fvj">${x.n}</span>${chip(x.r)}<span class="fvcl">${x.f}</span><span class="fvcl"><b>${x.t}</b></span><b>${x.a}</b><span class="mu">${fmtDay(x.d)}</span></div>`,
        )
        .join('') || '<div class="mu" style="padding:8px 2px">No transfers yet: League clubs trade players over the course of the season.</div>'
    }</div></div>
    <div class="fv3" style="margin-top:10px">${log(kk('in'), 'Arrivals', 0, 'fin2')}${log(kk('out'), 'Departures', 0)}${log(lns, 'Loans', 1)}</div>
    <div class="card fvsum" style="margin-top:10px">${[['Movements', L.length], ['Total spent', money(spent)], ['Total received', money(gain)], ['Balance', (gain - spent > 0 ? '+' : '') + money(gain - spent)], ['Most expensive', top ? top.n + ' (' + money(top.a) + ')' : '—'], ['Next refresh', MKRC[mkRN()] != null ? money(MKRC[mkRN()]) : 'None']].map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>`;
  } else if (k == 'rc') {
    body = mkSearch();
  } else if (k == 'of') {
    body = ofView();
  } else if (k == 'sv') {
    body = svView();
  } else if (k == 'pr') {
    body = loanView();
  } else if (k == 'cv') {
    const av = wl.map((n, j) => [plFindS(n), j, n]),
      on = av.filter(([p]) => p),
      off = av.filter(([p]) => !p);
    body = `<h2>Target list</h2><div class="card">${
      on.length
        ? '<div class="mkh"><span>Position</span><span>Player</span><span class="mkc">Team</span><span class="mkl2">Planet · Flux</span><span>Compat.</span><span>Rtg</span><span>Price</span><span></span></div>' +
          on
            .map(([p]) => {
              const c = plOwner(p.n) ? plOwner(p.n).name : 'Free agent',
                cp = compat(p, me().name);
              return `<div class="mkr" data-n="${mkEsc(p.n)}" onclick="prof('nm',this.dataset.n)"><b class="mkp" style="color:${col(p.p)}">${p.p}</b><span class="mkn"><b>${p.n}</b><small>${p.age || '—'} yrs</small></span><span class="mkc">${c}</span><span class="mkl2">${planet(p.og || c)}<small>${plFlu(p)}</small></span><span class="mkx ${cp >= 70 ? 'g' : cp >= 40 ? 'o' : 'r'}">${cp} %</span>${chip(p.o)}<b class="mkv">${money(price(p))}</b><span class="mka">${star(p.n)}<button class="p" onclick="event.stopPropagation();ofOpenN(this.closest('.mkr').dataset.n)">Offer</button></span></div>`;
            })
            .join('')
        : '<div class="mu">No players followed. In Search, tap a player\'s star to add him here.</div>'
    }${off
      .map(([p, j, n]) => `<div class="row"><span class="nm">${n} <span class="mu">is no longer available</span></span><button onclick="wlD(${j})">Remove</button></div>`)
      .join('')}</div>`;
  } else {
    body =
`<div class="card"><b>💰 ${money(S.cash)}</b> <span class="mu">(match income ×${DVM[dvOf(me())]} en ${dvName(dvOf(me()))})</span></div><h2>Stadium</h2><div class="card"><div class="row"><span class="nm">Stadium lvl ${S.st}/${STMAX} · ${stCap().toLocaleString('en-GB')} seats <span class="mu">estimated home takings: ${money(gate())}</span></span><button onclick="upS()" ${S.st >= STMAX || S.cash < stCost() ? 'disabled' : ''}>${S.st >= STMAX ? 'Max level' : '+ ' + money(stCost())}</button></div><div class="row"><span class="nm">Ticket price: ${S.tk} <span class="mu">(more expensive = fewer people)</span></span><button onclick="S.tk=Math.max(5,S.tk-1);save();render()">−</button><button onclick="S.tk=Math.min(25,S.tk+1);save();render()">+</button></div></div><h2>Staff</h2><div class="stfg">` +
    Object.keys(NS)
      .map(
        (k) =>
          `<div class="card stfc${V.hl == k ? ' stfh' : ''}" data-k="${k}"><span class="stfi">${STI[k]}</span><div class="stft"><b>${NS[k][0]}</b><span class="mu">${NS[k][1]}</span><span class="stfl" title="Level ${S.staff[k]} out of 5">${[1, 2, 3, 4, 5].map((n) => `<i${n <= S.staff[k] ? ' class="on"' : ''}></i>`).join('')}<em>lvl ${S.staff[k]}/5</em></span></div><button onclick="up('${k}')" ${S.staff[k] >= 5 || S.cash < S.staff[k] * 800 ? 'disabled' : ''}>${S.staff[k] >= 5 ? 'Max' : '+ ' + S.staff[k] * 800}</button></div>`,
      )
      .join('') +
    `</div>` +
    coachCard();
  }
  return head + body + '</div>' + ofModal();
}
// Coût des actualisations du marché entre deux matchs : 50 k puis 100 (maximum 2).
const MKRC = [50, 100];
// Nombre d'actualisations déjà faites avant ce match.
function mkRN() {
  return S.mkr && S.mkr.md == S.md ? S.mkr.n : 0;
}


// Améliore un poste du staff (entraîneur, kiné, analyste…) : coûte 800 k × niveau.
function up(k) {
  const c = S.staff[k] * 800;
  if (S.cash >= c && S.staff[k] < 5) {
    tx('Staff', -c);
    S.staff[k]++;
    save();
    render();
  }
}
// ===== NÉGOCIATION DES TRANSFERTS =====
// Acheter un joueur = déposer une offre. Le club répond au bout de 2 à 4 jours : acceptée, refusée, ou
// contre-offre (que l'on accepte ou refuse). Chaque négociation est enregistrée dans S.no :
// { n: nom, p: joueur, fee: offre, st: 'pend' | 'ctr' | 'acc' | 'rej' | 'exp', d0: jour de l'offre,
//   dr: jour de la réponse, cf: contre-offre, ex: dernier jour pour répondre, note: explication }.
const NEGACT = (x) => x.st == 'pend' || x.st == 'pl' || x.st == 'ctr' || x.st == 'pctr';
// Achat concret d'un joueur à un montant donné (vérifie l'argent et la place dans l'effectif).
function buyAt(np, fee) {
  const t = me();
  if (!lgCan(t, np)) return lgToast(np), false;
  if (S.cash < fee || sqN(t) >= 15) return false;
  tx('Transfers', -fee);
  const ow = plOwner(np.n),
    i = S.mkt.findIndex((q) => q.n == np.n);
  tlog('in', np, ow ? ow.name : 'Market', fee);
  if (i >= 0) S.mkt.splice(i, 1);
  else if (ow) {
    const j = ow.sq.findIndex((q) => q.n == np.n);
    if (j >= 0) ow.sq.splice(j, 1);
    autoLU(ow);
  }
  if (np.mkb) {
    S.mk = { b: S.season, pp: price(np) };
    delete np.mkb;
  }
  t.sq.push(np);
  join(np, t);
  return true;
}
// Ouvre la fenêtre d'offre pour un joueur (par nom).
function ofOpenN(n) {
  const p = plFindS(n);
  if (!p) return;
  V.mt = 'rc';
  ofFrom(p, (S.no || []).find((q) => q.n == p.n && NEGACT(q)));
}
// Numéros de maillot : choisis par le manager à l'achat (de 1 à 99, un seul joueur par numéro).
const numUser = (n, except) => me().sq.find((x) => x.n != except && pnum(me(), x) == n);
function numFree(pref, except) {
  let n = pref >= 1 && pref <= 99 ? pref : 2;
  for (let i = 0; i < 99 && numUser(n, except); i++) n = (n % 99) + 1;
  return n;
}
// Valeurs de départ d'une offre : transfert, prime de signature, salaire, prime de titre, durée.
function ofDef(p) {
  const d = { fee: price(p), sb: Math.max(1, Math.round(price(p) / 25)), sw: sal(p), tb: 0, ct: p.age >= 31 ? 2 : 3, num: numFree(p[numKey()] || 0, p.n) };
  for (let i = 0; i < 200 && plRatio(p, d) < 1.03; i++) d.sw++;
  return d;
}
function ofFrom(p, x, over) {
  // Quota d'étrangers de la division : recrutement bloqué au-delà.
  if (!lgCan(me(), p)) return lgToast(p);
  const d = ofDef(p);
  V.of = Object.assign({ n: p.n }, d, x ? { fee: x.fee, sb: x.sb, sw: x.sw, tb: x.tb || 0, ct: x.ct, num: x.num || d.num } : {}, over || {});
  render();
}
// Règle une condition de l'offre (par pas, par pourcentage de la valeur ou valeur saisie).
function ofSet(v, rel, k) {
  if (!V.of) return;
  k = k || 'fee';
  const p = plFind(V.of.n) || ((S.no || []).find((q) => q.n == V.of.n) || {}).p,
    pr = p ? price(p) : 100,
    mn = k == 'sb' || k == 'tb' ? 0 : 1;
  if (k == 'num') v = Math.round(v);
  let n = rel == 'pct' ? (pr * v) / 100 : rel == 'add' ? V.of[k] + v : v;
  if (!(n >= mn)) n = mn;
  V.of[k] = Math.round(k == 'ct' ? Math.min(4, n) : k == 'num' ? Math.min(99, n) : n);
  render();
}
// Rang de force de votre équipe (0 = la plus forte) et chance estimée de gagner le titre.
function teamRk() {
  try {
    const f = (t) => t.sq.reduce((a, p) => a + p.o, 0) / Math.max(1, t.sq.length),
      k = S.teams.slice().sort((a, b) => f(b) - f(a)).indexOf(me());
    return k < 0 ? 3 : k;
  } catch (e) {
    return 3;
  }
}
const titleP = () => [0.45, 0.25, 0.14, 0.08, 0.05, 0.03][Math.min(5, teamRk())];
// Ce que le joueur attend (par match) et la valeur de votre proposition pour lui.
function plWant(p, o) {
  let cp = 100;
  try {
    cp = compat(p, me().name);
  } catch (e) {}
  let w = (sal(p) + price(p) / 900) * (1 + 0.02 * Math.min(teamRk(), 6));
  if (cp < 50) w *= 1.15;
  if (p.age <= 23 && o.ct == 1) w *= 1.1;
  if (p.age >= 31 && o.ct >= 3) w *= 1.1;
  return w;
}
const plVal = (o) => o.sw + o.sb / (12 * o.ct) + (o.tb * titleP()) / 12;
const plRatio = (p, o) => plVal(o) / plWant(p, o);
// Décision du club vendeur sur le montant du transfert.
function clubDecide(x) {
  const p = x.p,
    pr = price(p),
    r = x.fee / pr,
    ow = plOwner(x.n);
  if (ow && ow.sq.length <= 10) return ['rej', 'The club cannot let one more player go: its squad is too thin.'];
  if (r >= 1.1) return Math.random() < 0.95 ? ['acc'] : ['rej', 'The selling club finally changed its mind.'];
  if (r >= 1) return Math.random() < 0.8 ? ['acc'] : ['ctr', Math.round(pr * (1.05 + Math.random() * 0.1))];
  if (r >= 0.85) return ['ctr', Math.round(pr * (1 + Math.random() * 0.08))];
  if (r >= 0.7) return Math.random() < 0.35 ? ['ctr', Math.round(pr * 1.05)] : ['rej', 'Offer judged insufficient by the selling club.'];
  return ['rej', 'Offer judged insulting: the club refused to talk.'];
}
// Décision du joueur sur ses conditions personnelles.
function plDecide(x) {
  const p = x.p;
  let cp = 100;
  try {
    cp = compat(p, me().name);
  } catch (e) {}
  if (cp < 30 && Math.random() < 0.4) return ['rej', 'The player refuses to join a club whose Flux doesn\'t suit him.'];
  const rp = plRatio(p, x),
    need = () => Math.max(x.sw + 1, Math.ceil(x.sw + (plWant(p, x) - plVal(x)) * 1.03));
  if (rp >= 1) return ['acc'];
  if (rp >= 0.85) return ['ctr', need()];
  if (rp >= 0.65) return Math.random() < 0.3 ? ['ctr', need()] : ['rej', 'The player judges your terms insufficient.'];
  return ['rej', 'The player refuses: your terms are far below his expectations.'];
}
// Dépose l'offre : le club répond dans quelques jours, puis le joueur.
function ofSend() {
  const o = V.of;
  if (!o) return;
  const p = plFind(o.n);
  if (!p) return;
  S.no = S.no || [];
  S.no.forEach((q) => {
    if (q.n == p.n && NEGACT(q)) {
      q.st = 'rej';
      q.note = 'Replaced by a new offer.';
    }
  });
  const fee = Math.max(1, Math.round(+o.fee || 0)),
    sb = Math.max(0, Math.round(+o.sb || 0));
  if (fee + sb > S.cash || sqN(me()) >= 15 || numUser(Math.round(+o.num || 0), p.n)) return;
  const ow = plOwner(p.n);
  const x = {
    id: Date.now() + Math.random(),
    n: p.n,
    p: JSON.parse(JSON.stringify(p)),
    fee,
    sb,
    sw: Math.max(1, Math.round(+o.sw || 1)),
    tb: Math.max(0, Math.round(+o.tb || 0)),
    ct: Math.min(4, Math.max(1, +o.ct || 3)),
    num: Math.min(99, Math.max(1, Math.round(+o.num || 2))),
    cl: ow ? ow.name : 'The player\'s agent',
    st: 'pend',
    d0: S.day,
    dr: S.day + 2 + ((Math.random() * 3) | 0),
  };
  // Joueur très convoité : un club rival peut lancer une enchère en direct (js/encheres.js).
  if (typeof aucTry == 'function' && aucTry(x, p)) return save();
  S.no.unshift(x);
  if (S.no.length > 30) S.no.length = 30;
  V.of = null;
  V.mt = 'of';
  if (p.mkb) negTick();
  save();
  render();
}
// Récapitulatif des conditions d'une offre.
const ofTerms = (x, sw) =>
  `Transfer <b>${money(x.fee)}</b> · signing bonus ${money(x.sb)} · wages <b>${sw || x.sw}</b> / match · title bonus ${money(x.tb || 0)} · ${x.ct} year${x.ct > 1 ? 's' : ''}`;
// Conclut le transfert : paie le montant et la prime, applique salaire, prime de titre et durée.
function ofSign(x, auto) {
  if (x.p && !lgCan(me(), x.p)) {
    x.st = 'exp';
    x.note = lgNo(x.p);
    mail('Transfer cancelled: ' + x.n, lgNo(x.p));
    return false;
  }
  if (S.cash < x.fee + x.sb || sqN(me()) >= 15) {
    if (auto) {
      x.st = 'exp';
      x.note = 'Insufficient funds or squad full at the time of signing.';
      mail('Transfer cancelled: ' + x.n, 'Everything was settled for ' + x.n + ', but the signing could not go through (insufficient funds or squad full).');
    }
    return false;
  }
  if (!plFindS(x.n)) {
    x.st = 'exp';
    x.note = 'The player is no longer available.';
    mail('Transfer cancelled: ' + x.n, x.n + ' is no longer available (transferred elsewhere).');
    return false;
  }
  const np = x.p;
  delete np.num;
  if (!buyAt(np, x.fee)) return false;
  np.num = numFree(x.num || 2, np.n);
  if (x.sb > 0) tx('Bonuses', -x.sb);
  np.sw = x.sw;
  np.tb = x.tb || 0;
  np.ct = x.ct;
  x.st = 'acc';
  x.note = 'Transfer completed.';
  mail('Transfer completed: ' + x.n, x.cl + ' confirms the departure of ' + x.n + ' to your club (' + money(x.fee) + '). ' + x.n + ' signs for ' + x.ct + ' year' + (x.ct > 1 ? 's' : '') + ', with wages of ' + x.sw + ' per match' + (x.sb ? ' and a signing bonus of ' + money(x.sb) + '' : '') + (x.tb ? '; title bonus: ' + money(x.tb) + '' : '') + '. He will wear no. ' + np.num + (np.num != x.num ? ' (no. ' + x.num + ' had been assigned in the meantime)' : '') + '. Welcome!');
  return true;
}
// Chaque jour : le club puis le joueur répondent aux offres arrivées à échéance ; les contre-offres expirent.
function negTick() {
  try {
    (S.no || []).forEach((x) => {
      const h = !!x.p.mkb;
      if (x.st == 'pend' && (h || S.day >= x.dr)) {
        const d = h ? ['acc'] : clubDecide(x);
        if (d[0] == 'acc') {
          x.st = 'pl';
          x.dr = h ? S.day : S.day + 1 + ((Math.random() * 2) | 0);
          mail('Agreement from ' + x.cl + ' for ' + x.n, x.cl + ' accepts your offer of ' + money(x.fee) + ' for ' + x.n + '. The player must now consider your personal terms: signing bonus, wages and title bonus.');
        } else if (d[0] == 'ctr') {
          x.st = 'ctr';
          x.cf = Math.max(d[1], x.fee + 10);
          x.ex = S.day + 3;
          mail('Counter-offer from ' + x.cl + ' for ' + x.n, x.cl + ' responds to your offer of ' + money(x.fee) + ' for ' + x.n + ': the club asks for ' + money(x.cf) + '. You have 3 days to accept or decline (Transfers > Offers).');
        } else {
          x.st = 'rej';
          x.note = d[1];
          mail('Offer declined by ' + x.cl + ' : ' + x.n, x.cl + ' declines your offer of ' + money(x.fee) + ' for ' + x.n + '. ' + d[1]);
        }
      }
      if (x.st == 'pl' && (h || S.day >= x.dr)) {
        const d = h ? ['acc'] : plDecide(x);
        if (d[0] == 'acc') ofSign(x, true);
        else if (d[0] == 'ctr') {
          x.st = 'pctr';
          x.pc = { sw: d[1] };
          x.ex = S.day + 3;
          mail('Counter-proposal from ' + x.n, x.n + ' is tempted by your project, but asks for wages of ' + d[1] + ' per match (instead of ' + x.sw + '). You have 3 days to accept or decline (Transfers > Offers).');
        } else {
          x.st = 'rej';
          x.note = d[1];
          mail('The player refuses: ' + x.n, x.n + ' will not sign. ' + d[1]);
        }
      } else if ((x.st == 'ctr' || x.st == 'pctr') && S.day > x.ex) {
        x.st = 'exp';
        x.note = 'The counter-proposal has expired.';
      }
    });
  } catch (e) {}
}
// Accepte la contre-offre du club (montant) ou la contre-proposition du joueur (salaire).
function negAccept(j) {
  const x = (S.no || [])[j];
  if (!x) return;
  if (x.st == 'ctr') {
    if (S.cash < x.cf + x.sb || sqN(me()) >= 15) return;
    x.fee = x.cf;
    x.st = 'pl';
    x.dr = S.day + 1;
  } else if (x.st == 'pctr') {
    x.sw = x.pc.sw;
    if (!ofSign(x)) return;
  } else return;
  save();
  render();
}
// Refuse une contre-offre ou retire une offre en attente.
function negNo(j) {
  const x = (S.no || [])[j];
  if (!x || !NEGACT(x)) return;
  x.note = x.st == 'ctr' || x.st == 'pctr' ? 'You declined the counter-proposal.' : 'You withdrew your offer.';
  x.st = 'rej';
  save();
  render();
}
// Une ligne de réglage de la fenêtre d'offre.
const ofRow = (l, k, st, mn, sfx) =>
  `<div class="ofg"><span>${l}</span><div class="ofa2"><button onclick="ofSet(${-st},'add','${k}')">−${st}</button><input type="number" min="${mn}" value="${V.of[k]}" onchange="ofSet(+this.value,'abs','${k}')"><button onclick="ofSet(${st},'add','${k}')">+${st}</button></div><em>${sfx}</em></div>`;
// Fenêtre « Faire une offre ».
function ofModal() {
  const o = V.of;
  if (!o) return '';
  const p = plFind(o.n) || ((S.no || []).find((q) => q.n == o.n) || {}).p;
  if (!p) return '';
  ensure(p);
  const pr = price(p),
    fee = Math.max(1, Math.round(+o.fee || 0)),
    r = fee / pr,
    full = sqN(me()) >= 15,
    broke = fee + o.sb > S.cash,
    tone = r >= 1.1 ? ['Very generous: acceptance almost certain', '#2fb36b'] : r >= 1 ? ['Fair: good chances', '#62c14a'] : r >= 0.85 ? ['A bit low: the club may make a counter-offer', '#e0a526'] : r >= 0.7 ? ['Low: refusal likely', '#e8743b'] : ['Insulting: refusal almost certain', '#e5484d'],
    rp = plRatio(p, o),
    tp = rp >= 1 ? ['The player will be won over', '#2fb36b'] : rp >= 0.85 ? ['He may ask for better wages', '#e0a526'] : rp >= 0.65 ? ['Insufficient: refusal likely', '#e8743b'] : ['Very insufficient: refusal almost certain', '#e5484d'],
    ex = (S.no || []).find((q) => q.n == p.n && NEGACT(q)),
    nuX = numUser(Math.round(+o.num || 0), p.n);
  return `<div class="mo" onclick="V.of=null;render()"><div class="card ofm" onclick="event.stopPropagation()"><div class="ofh"><b>Make an offer</b><button class="pfx" onclick="V.of=null;render()" aria-label="Close">✕</button></div><div class="ofp"><div class="pg">${pc(p, '', 'void 0', '')}</div><div class="ofi"><b>${p.n}</b><div class="mu">${p.p} · ${p.age || '—'} yrs · rating ${p.o}</div><div class="ofk"><span>Estimated value</span><b>${pr}</b></div><div class="ofk"><span>Current wages</span><b>${sal(p)} / match</b></div><div class="ofk"><span>Your credits</span><b>${S.cash}</b></div></div></div>${ex ? `<div class="mu" style="margin:6px 0">A negotiation is already under way for this player: a new offer will replace it.</div>` : ''}<h3 class="ofh3">The selling club</h3>${ofRow('Transfer fee', 'fee', 10, 1, 'credits')}<div class="ctl" style="justify-content:center;margin:4px 0">${[[80, '80 %'], [100, 'Value'], [110, '110 %'], [125, '125 %']].map(([v, l]) => `<button onclick="ofSet(${v},'pct')">${l}</button>`).join('')}</div><div class="oft" style="color:${tone[1]}">${tone[0]}</div><h3 class="ofh3">The player</h3>${ofRow('Signing bonus', 'sb', 5, 0, 'paid on signing')}${ofRow('Wages', 'sw', 1, 1, 'per match')}${ofRow('Title bonus', 'tb', 10, 0, 'if you win the league (≈ ' + Math.round(titleP() * 100) + '% chance)')}<div class="ofg"><span>Contract length</span><div class="ofa2">${[1, 2, 3, 4].map((n) => `<button class="${o.ct == n ? 'p' : ''}" onclick="ofSet(${n},'abs','ct')">${n} year${n > 1 ? 's' : ''}</button>`).join('')}</div></div><div class="oft" style="color:${tp[1]}">${tp[0]}</div>${ofRow('Shirt number', 'num', 1, 1, '1 à 99')}${nuX ? `<div class="oft" style="color:#e5484d">No. ${o.num} is already worn by ${nuX.n}: choose another number.</div>` : `<div class="oft" style="color:#2fb36b">No. ${o.num} is free.</div>`}<div class="mu" style="text-align:center">The club replies within 2 to 4 days, then the player considers your terms. Nothing is paid before agreement: cost on signing <b>${money(fee + o.sb)}</b></div>${full ? '<div class="oft" style="color:#e5484d">Squad full (15 players): sell a player first.</div>' : ''}${broke ? '<div class="oft" style="color:#e5484d">You don\'t have enough credits (transfer + bonus).</div>' : ''}<div class="ctl" style="justify-content:center;margin-top:8px"><button class="p" onclick="ofSend()" ${full || broke || nuX ? 'disabled' : ''}>Submit the offer</button><button onclick="V.of=null;render()">Cancel</button></div></div></div>`;
}
// Onglet « Offres » : offres en attente, contre-propositions à traiter et historique.
function ofView() {
  const L = S.no || [],
    A = L.map((x, j) => [x, j]).filter(([x]) => NEGACT(x)),
    H = L.map((x, j) => [x, j]).filter(([x]) => !NEGACT(x)).slice(0, 12),
    sT = { acc: 'Accepted', rej: 'Declined', exp: 'Cancelled' },
    row = ([x, j]) => {
      const cant = S.cash < x.fee + x.sb || sqN(me()) >= 15;
      let b;
      if (x.st == 'pend') b = `<span class="mu">${x.cl} will reply in ${Math.max(0, x.dr - S.day)} day${x.dr - S.day > 1 ? 's' : ''}</span><button onclick="negNo(${j})">Withdraw the offer</button>`;
      else if (x.st == 'pl') b = `<span class="mu">${x.cl} agrees; ${x.n} is considering your terms (reply in ${Math.max(0, x.dr - S.day)} day${x.dr - S.day > 1 ? 's' : ''})</span><button onclick="negNo(${j})">Withdraw the offer</button>`;
      else if (x.st == 'ctr') b = `<span class="oft2">${x.cl} asks for <b>${money(x.cf)}</b> (instead of ${x.fee})</span><span class="mu">To handle before ${fmtDay(x.ex)}</span><button class="p" onclick="negAccept(${j})" ${S.cash < x.cf + x.sb || sqN(me()) >= 15 ? 'disabled' : ''}>Accept (${money(x.cf)})</button><button onclick="negNo(${j})">Decline</button><button onclick="ofRe(${j})">Negotiate</button>`;
      else b = `<span class="oft2">${x.n} asks for wages of <b>${x.pc.sw}</b> / match (instead of ${x.sw})</span><span class="mu">To handle before ${fmtDay(x.ex)}</span><button class="p" onclick="negAccept(${j})" ${cant ? 'disabled' : ''}>Accept</button><button onclick="negNo(${j})">Decline</button><button onclick="ofRe(${j})">Negotiate</button>`;
      return `<div class="ofr"><div class="ofc"><b>${x.n}</b><span class="mu">${x.p.p} · rating ${x.p.o} · value ${money(price(x.p))} · ${x.cl}</span><span class="mu ofct">${ofTerms(x)}</span></div><div class="ofs">${b}</div></div>`;
    };
  return `<h2>Transfer offers ${hp('mt3')}</h2><div class="card">${A.map(row).join('') || '<div class="mu">No negotiations under way. In Search, tap a player to submit an offer.</div>'}</div><h2>History</h2><div class="card hscr">${H.map(([x]) => `<div class="ofr"><div class="ofc"><b>${x.n}</b><span class="mu">${x.cl || ''} · ${ofTerms(x)}</span>${x.note ? `<span class="mu">${x.note}</span>` : ''}</div><div class="ofs"><span class="ofb ${x.st}">${sT[x.st] || ''}</span></div></div>`).join('') || '<div class="mu">No history.</div>'}</div>`;
}
// Aperçu : liste des joueurs dont l'offre est en attente (cliquable, ouvre l'onglet Offres).
function ovNeg() {
  const A = (S.no || []).filter(NEGACT),
    d = (x) => Math.max(0, x.dr - S.day),
    tx2 = (x) => (x.st == 'pend' ? x.cl + ' replies in ' + d(x) + ' j' : x.st == 'pl' ? 'The player replies in ' + d(x) + ' j' : x.st == 'ctr' ? 'Club counter-offer: ' + x.cf + ' cr.' : 'The player asks for ' + x.pc.sw + ' / match');
  const SV = (S.sl || []).filter((l) => l.of.length),
    svr = SV.map((l) => `<div class="row ovn act" onclick="V.mt='sv';go2('mkt')"><span class="nm">${l.n}</span><span class="mu">Sale: ${l.of.length} offer${l.of.length > 1 ? 's' : ''} to consider</span></div>`).join('');
  if (!A.length) return svr;
  return (
    svr +
    A.slice(0, 5)
      .map((x) => `<div class="row ovn${x.st == 'ctr' || x.st == 'pctr' ? ' act' : ''}" onclick="V.mt='of';go2('mkt')"><span class="nm">${x.n}</span><span class="mu">${tx2(x)}</span></div>`)
      .join('') + (A.length > 5 ? `<div class="mu">+ ${A.length - 5} other${A.length > 6 ? 's' : ''} offer${A.length > 6 ? 's' : ''}</div>` : '')
  );
}
// Rouvre la fenêtre d'offre à partir d'une négociation (montant ou salaire demandé repris).
function ofRe(j) {
  const x = (S.no || [])[j];
  if (!x) return;
  const p = plFind(x.n) || x.p;
  ofFrom(p, x, x.st == 'ctr' ? { fee: x.cf } : x.pc ? { sw: x.pc.sw } : {});
}
// Verse les primes de titre promises aux joueurs de l'équipe.
function tbPay(w) {
  try {
    const n = me().sq.reduce((a, p) => a + (p.tb || 0), 0);
    if (n > 0) {
      tx('Bonuses', -n);
      mail('Title bonuses paid', 'You have won ' + w + ' : ' + money(n) + ' in bonuses are paid to the players concerned.');
    }
  } catch (e) {}
}

// ===== VENTE DE JOUEURS : mise en vente, offres des clubs, étude de l'offre =====
// S.sl : joueurs en vente { n, ask: prix demandé, sb: prime à la signature demandée, cp: 1 si paiement comptant uniquement,
//   d0, ex: dernier jour, of: [offres] }.
// Une offre : { c: indice du club, fee: montant, sb: prime à la signature, pay: 0 comptant | 1 en deux fois, ex: dernier jour pour répondre, cn: 1 si montant revu }.
// La prime est toujours versée tout de suite ; le montant peut être payé en deux fois (60 % puis le solde 30 jours plus tard).
// S.sp : versements différés { d: jour, a: montant, n: joueur, cn: club }. S.sh : historique des ventes.
const SOX = 5,
  slHist = (n, cl, fee, st) => {
    S.sh = S.sh || [];
    S.sh.unshift({ n, cl, fee, st, d: S.day });
    if (S.sh.length > 12) S.sh.length = 12;
  },
  slCnt = () => (S.sl || []).reduce((a, l) => a + l.of.length, 0),
  slNow = (o) => (o.sb || 0) + (o.pay ? Math.round(o.fee * 0.6) : o.fee),
  slRat = (r) => (r <= 0.9 ? ['Low price: offers will come quickly', '#2fb36b'] : r <= 1.1 ? ['Market price: regular offers', '#62c14a'] : r <= 1.3 ? ['High price: offers will be rarer', '#e0a526'] : ['Very high price: almost no offers', '#e5484d']);
// Choisit un joueur dans la grille : prépare les conditions de vente.
function svSel(i) {
  const p = me().sq[i];
  if (p && !(S.sl || []).some((l) => l.n == p.n)) V.vf = { i, ask: price(p), sb: 0, cp: 0, du: 30 };
  render();
}
// Règle une condition (valeur absolue ou +/−).
function svSet(k, v, add) {
  const f = V.vf;
  if (!f) return;
  f[k] = add ? f[k] + v : +v;
  if (k == 'ask') f.ask = Math.max(1, Math.round(f.ask || 1));
  if (k == 'sb') f.sb = Math.max(0, Math.round(f.sb || 0));
  render();
}
// Met le joueur choisi sur le marché de vente.
function svList() {
  const t = me(),
    f = V.vf,
    p = t.sq[f ? f.i : -1];
  if (!p || sqN(t) <= 11) return;
  S.sl = S.sl || [];
  if (S.sl.some((l) => l.n == p.n)) return;
  const du = [15, 30, 45].includes(f.du) ? f.du : 30;
  S.sl.unshift({ n: p.n, ask: Math.max(1, Math.round(f.ask || price(p))), sb: Math.max(0, Math.round(f.sb || 0)), cp: f.cp ? 1 : 0, d0: S.day, ex: S.day + du, of: [] });
  V.vf = null;
  mail('Up for sale: ' + p.n, p.n + ' is now on the transfer market, at ' + money(S.sl[0].ask) + '' + (S.sl[0].sb ? ' plus a ' + S.sl[0].sb + ' signing bonus' : '') + '. Interested clubs will send their offers: you will consider them in Transfers > Sale. The listing lasts ' + du + ' days.');
  save();
  render();
}
// Retire un joueur de la vente (les offres en cours sont annulées).
function svWd(li) {
  const l = (S.sl || [])[li];
  if (!l) return;
  slHist(l.n, '', 0, 'wd');
  S.sl.splice(li, 1);
  save();
  render();
}
// Refuse une offre.
function svNo(li, oi) {
  const l = (S.sl || [])[li],
    o = l && l.of[oi];
  if (!o) return;
  slHist(l.n, S.teams[o.c].name, o.fee + (o.sb || 0), 'rej');
  l.of.splice(oi, 1);
  save();
  render();
}
// Contre-proposition : le club accepte (montant revu, à valider) ou retire son offre.
function svCt(li, oi, f) {
  const l = (S.sl || [])[li],
    o = l && l.of[oi];
  if (!o || o.cn) return;
  const cn = S.teams[o.c].name;
  if (Math.random() < (f <= 1.1 ? 0.55 : 0.25)) {
    o.fee = Math.round(o.fee * f);
    o.sb = Math.round((o.sb || 0) * f);
    o.cn = 1;
    o.ex = Math.max(o.ex, S.day + 2);
    mail('Counter-proposal accepted: ' + l.n, cn + ' agrees to raise its offer for ' + l.n + ' : ' + money((o.fee + o.sb)) + ' in total. It\'s up to you (Transfers > Sale).');
  } else {
    slHist(l.n, cn, o.fee + (o.sb || 0), 'rej');
    l.of.splice(oi, 1);
    mail('Offer withdrawn: ' + l.n, cn + ' refuses your counter-proposal and withdraws its offer for ' + l.n + '.');
  }
  save();
  render();
}
// Accepte une offre : le joueur part et l'argent arrive (prime tout de suite ; montant comptant, ou 60 % puis le solde 30 jours plus tard).
function svAcc(li, oi) {
  const l = (S.sl || [])[li],
    o = l && l.of[oi],
    t = me(),
    k = 'sv' + li + '_' + oi;
  if (!o) return;
  if (ST.cf && V.mk != k) {
    V.mk = k;
    return render();
  }
  V.mk = null;
  const i = t.sq.findIndex((p) => p.n == l.n),
    c = S.teams[o.c];
  if (i < 0 || sqN(t) <= 11 || c.sq.length >= 15) {
    V.svn = 'Sale not possible: minimum squad (11 players) or buying club full.';
    return render();
  }
  V.svn = '';
  V.sel = null;
  const p = t.sq[i],
    nm = t.lu.map((x) => t.sq[x].n),
    tot = o.fee + (o.sb || 0),
    now = slNow(o);
  tx('Transfers', now);
  if (tot > now) (S.sp = S.sp || []).push({ d: S.day + 30, a: tot - now, n: p.n, cn: c.name });
  tlog('out', p, c.name, tot);
  t.sq.splice(i, 1);
  c.sq.push(p);
  join(p, c);
  t.lu = nm.map((n) => t.sq.findIndex((q) => q.n == n));
  if (t.lu.includes(-1)) autoLU(t);
  autoLU(c);
  slHist(p.n, c.name, tot, 'sold');
  S.sl.splice(li, 1);
  mail('Sale completed: ' + p.n, p.n + ' joins ' + c.name + ' for ' + money(tot) + '' + (tot > now ? ' : ' + now + ' paid now, ' + (tot - now) + ' in 30 days.' : '.'));
  save();
  render();
}
// Chaque jour : versements différés, offres expirées, mises en vente terminées, nouvelles offres.
function saleTick() {
  if (S.mode == 'D' && S.ctx == 'C' && S.alt) agInL(saleTick0);
  else saleTick0();
}
function saleTick0() {
  try {
    const t = me();
    S.sp = (S.sp || []).filter((x) => {
      if (S.day < x.d) return true;
      tx('Transfers', x.a);
      mail('Sale balance received', x.cn + ' pays the balance of ' + money(x.a) + ' for ' + x.n + '.');
      return false;
    });
    if (!(S.sl || []).length) return;
    S.sl = S.sl.filter((l) => {
      const p = t.sq.find((q) => q.n == l.n);
      if (!p) return false;
      l.of = l.of.filter((o) => {
        if (S.day <= o.ex) return true;
        slHist(l.n, S.teams[o.c].name, o.fee + (o.sb || 0), 'exp');
        return false;
      });
      if (S.day > l.ex && !l.of.length) {
        slHist(l.n, '', 0, 'exp');
        mail('End of listing: ' + l.n, 'No offer accepted for ' + l.n + ': he is no longer on the market. You can list him again whenever you like.');
        return false;
      }
      if (S.day <= l.ex && l.of.length < 3 && Math.random() < 0.14) {
        const cl = S.teams.map((x, i) => i).filter((i) => i != S.t && S.teams[i].sq.length < 15 && !l.of.some((o) => o.c == i)),
          D = l.ask + (l.sb || 0),
          bud = Math.round(price(p) * (0.8 + Math.random() * 0.45));
        if (cl.length && bud >= D * 0.75) {
          const ci = cl[(Math.random() * cl.length) | 0],
            pay = !l.cp && Math.random() < 0.35 ? 1 : 0;
          let T = Math.round(Math.min(bud, D * 1.05));
          if (pay) T = Math.round(T * 1.12);
          const sb = Math.round((T * (l.sb || 0)) / D),
            o = { c: ci, fee: T - sb, sb, pay, ex: S.day + SOX };
          l.of.push(o);
          mail('Offer from ' + S.teams[ci].name + ' for ' + p.n, S.teams[ci].name + ' offers ' + money(T) + ' for ' + p.n + (sb ? ' (including ' + sb + ' signing bonus)' : '') + ' (value ' + price(p) + ', your price ' + D + ')' + (pay ? ', paid in two instalments' : '') + '. Consider the offer in Transfers > Sale: you have ' + SOX + ' days to reply.');
        }
      }
      return true;
    });
  } catch (e) {}
}
// Onglet « Vente ».
function svView() {
  me().sq.forEach(ensure);
  const t = me(),
    L = S.sl || [],
    H = S.sh || [],
    cn = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' },
    PO = { GK: 0, DEF: 1, MID: 2, ATT: 3 },
    listed = new Set(L.map((l) => l.n)),
    all = t.sq.map((p, i) => [p, i]).sort((a, b) => PO[a[0].p] - PO[b[0].p] || b[0].o - a[0].o),
    f = V.vf && t.sq[V.vf.i] && !listed.has(t.sq[V.vf.i].n) ? V.vf : null,
    sp = f ? t.sq[f.i] : null,
    low = sqN(t) <= 11,
    stT = { sold: 'Sold', rej: 'Offer declined', exp: 'Expired', wd: 'Taken off sale' },
    tile = ([p, i]) => pcC(p, (f && f.i == i ? 'sel ' : '') + (listed.has(p.n) ? 'svl' : ''), `svSel(${i})`),
    st = (k, l, step, mn) => `<div class="ofg"><span>${l}</span><div class="ofa2"><button onclick="svSet('${k}',${-step},1)">−${step}</button><input type="number" min="${mn}" value="${f ? f[k] : 0}" onchange="svSet('${k}',this.value)"><button onclick="svSet('${k}',${step},1)">+${step}</button></div></div>`,
    D = f ? f.ask + f.sb : 0,
    rt = sp ? slRat(D / price(sp)) : null,
    panel = sp
      ? `<div class="card svp"><div class="svh"><span class="entpo" style="background:${cn[sp.p]}">${sp.p}</span><b>${sp.n}</b><span class="mu">lvl ${sp.o} · ${sp.age} yrs · value ${money(price(sp))}</span></div>${st('ask', 'Asking price (cr.)', 50, 1)}${st('sb', 'Signing bonus (cr.)', 10, 0)}<div class="ofg"><span>Payment accepted</span><select onchange="svSet('cp',+this.value)"><option value="0" ${f.cp ? '' : 'selected'}>Cash or two instalments</option><option value="1" ${f.cp ? 'selected' : ''}>Cash only</option></select></div><div class="ofg"><span>Listing duration</span><select onchange="svSet('du',+this.value)">${[15, 30, 45].map((d) => `<option value="${d}" ${f.du == d ? 'selected' : ''}>${d} days</option>`).join('')}</select></div><div class="mu" style="margin:6px 0;color:${rt[1]}"><b>${rt[0]}</b>: you're asking ${money(D)} in total (${Math.round((100 * D) / price(sp))}% of value)${t.lu.includes(f.i) ? ' · ⚠ starter: his departure will weaken the team' : ''}${low ? ' · minimum squad reached (11 players)' : ''}</div><div class="mu">The bonus is always paid straight away; the price can be paid in two instalments (60% then the balance 30 days later) if you accept it.</div><div class="ctl" style="margin-top:8px"><button class="p" onclick="svList()" ${low ? 'disabled' : ''}>Put up for sale</button><button onclick="V.vf=null;render()">Cancel</button></div></div>`
      : '<div class="mu" style="margin-top:8px">Tap a player above to set the terms of his sale.</div>',
    form = `<div class="card"><b>Put a player up for sale</b>${hp('sv')}<div class="mu" style="margin:4px 0 8px">Choose a player, then set your terms. He appears on the market: interested clubs send their offers, which you consider here.</div><div class="pg" style="grid-template-columns:repeat(auto-fill,minmax(100px,1fr))">${all.map(tile).join('')}</div>${panel}</div>`,
    row = (l, li) => {
      const p = t.sq.find((q) => q.n == l.n) || { p: '', o: 0 },
        dl = Math.max(0, l.ex - S.day);
      return `<div class="card svc"><div class="svh"><span class="entpo" style="background:${cn[p.p] || '#888'}">${p.p}</span><b>${l.n}</b><span class="mu">rating ${p.o} · value ${money(price(p))} · asking ${money(l.ask)}${l.sb ? ' + ' + l.sb + ' bonus' : ''}${l.cp ? ' · in full' : ''} · ${dl > 0 ? dl + ' day' + (dl > 1 ? 's' : '') + ' left' : 'last day'}</span>${l.of.length ? `<span class="svd" title="Offers to consider">${l.of.length} offer${l.of.length > 1 ? 's' : ''}</span>` : ''}<button onclick="svWd(${li})">Take off sale</button></div>${
        l.of.length
          ? l.of
              .map((o, oi) => {
                const c = S.teams[o.c],
                  tot = o.fee + (o.sb || 0),
                  now = slNow(o),
                  ok = V.mk == 'sv' + li + '_' + oi;
                return `<div class="ofr"><div class="ofc"><b>${c.name}</b><span class="mu">Total <b>${money(tot)}</b> (${Math.round((100 * tot) / price(p))}% of value): price ${o.fee}${o.sb ? ' + signing bonus ' + o.sb : ''}</span><span class="mu">${o.pay ? 'Paid in two instalments: ' + now + ' cr. now, ' + (tot - now) + ' cr. in 30 days' : 'Paid in cash'}</span><span class="mu">Reply before ${fmtDay(o.ex)}${o.cn ? ' · amount revised after your counter-proposal' : ''}</span></div><div class="ofs"><button class="p" onclick="svAcc(${li},${oi})">${ok ? 'Confirm?' : 'Accept'}</button>${o.cn ? '' : `<button onclick="svCt(${li},${oi},1.1)">Counter +10%</button><button onclick="svCt(${li},${oi},1.25)">Counter +25%</button>`}<button onclick="svNo(${li},${oi})">Decline</button></div></div>`;
              })
              .join('')
          : '<div class="mu" style="padding:6px 2px">No offers yet: the player is visible on the market.</div>'
      }</div>`;
    };
  return `<h2>Player sales ${hp('sv2')}</h2>${V.svn ? `<div class="card" style="border-color:#e5484d">${V.svn}</div>` : ''}${L.length ? L.map(row).join('') : ''}${form}${(S.sp || []).length ? `<div class="card"><b>Upcoming payments</b>${S.sp.map((x) => `<div class="row"><span class="nm">${x.n} <span class="mu">${x.cn}</span></span><span class="mu">+${money(x.a)} on ${fmtDay(x.d)}</span></div>`).join('')}</div>` : ''}<h2>History</h2><div class="card">${H.map((x) => `<div class="row"><span class="nm">${x.n} <span class="mu">${x.cl || ''}</span></span><span class="mu">${stT[x.st]}${x.fee ? ' · ' + x.fee + ' cr.' : ''} · ${fmtDay(x.d)}</span></div>`).join('') || '<div class="mu">No sales yet.</div>'}</div>`;
}
// Démarre la phase finale de la Cup.
function cupStart() {
  if (S.ctx == 'C') {
    const G = [0, 1, 2, 3].map((g) => stdg(S.teams.filter((t) => t.g === g)).map((t) => S.teams.indexOf(t)));
    S.cup = {
      q: [0, 1, 2, 3].map((g) => G[g][0]).concat([0, 1, 2, 3].map((g) => G[g][1])),
      res: [],
      champ: null,
      next: [],
    };
    cupRound();
    save();
    return render();
  }
  const o = stdg(grpOf(me())).map((t) => S.teams.indexOf(t));
  S.cup = { q: o.slice(0, o.length >= 8 ? 8 : 4), res: [], champ: null, next: [] };
  cupRound();
  save();
  render();
}
// Joue un tour de la phase finale de la Cup (quarts, demies, finale).
function cupRound() {
  const q = S.cup.q;
  S.cup.next = [];
  let um = null;
  for (let i = 0; i < q.length / 2; i++) {
    const h = q[i],
      a = q[q.length - 1 - i];
    if (h == S.t || a == S.t) um = [h, a];
    else {
      const M = mk(h, a);
      for (let j = 1; j <= 30; j++) {
        M.min = j * 3;
        tick(M);
      }
      if (S.ctx == 'C' && M.sc[0] == M.sc[1]) koSim(M);
      S.cup.next.push(cupWin(M));
    }
  }
  if (um) {
    V.m = mk(...um);
    V.lnx = 0;
    V.mxp = null;
    V.mxd = 0;
    V.m.cup = 1;
    if (typeof tifoTry == 'function') tifoTry(V.m, q.length);
    V.sub = 3;
    V.tab = 'match';
  } else cupAdvance();
}
// Désigne le vainqueur d'un match de Cup (tirs au but si égalité).
function cupWin(M) {
  const tie = M.sc[0] == M.sc[1],
    w = M.gw != null ? (M.gw == 0 ? M.h : M.a) : tie ? (Math.random() < 0.5 ? M.h : M.a) : M.sc[0] > M.sc[1] ? M.h : M.a;
  S.cup.res.push(`${M.t[0].name} ${M.sc[0]}-${M.sc[1]} ${M.t[1].name}${M.pen ? ` (a.p., t.a.b. ${M.pen[0]}-${M.pen[1]})` : M.et ? ' (a.e.t., golden goal)' : tie ? ' (t.a.b.)' : ''}`);
  return w;
}
// ----- Prolongation et tirs au but (phase finale de la Galactik Cup) -----
// Ordre des tireurs : attaquants, milieux, défenseurs (les meilleurs d'abord), gardien en dernier.
function psoOrd(t) {
  const sl = slots(t.form),
    L = t.lu.map((li, k) => [t.sq[li], sl[k]]).filter((x) => x[0]),
    W = { ATT: 3, MID: 2, DEF: 1 },
    gk = L.find((x) => x[1] == 'GK'),
    f = L.filter((x) => x[1] != 'GK')
      .sort((a, b) => (W[b[1]] || 0) * 10 + b[0].o - ((W[a[1]] || 0) * 10 + a[0].o))
      .map((x) => x[0]);
  if (gk) f.push(gk[0]);
  return { ord: f, gk: gk ? gk[0] : f[f.length - 1] };
}
// Vainqueur de la séance s'il est déjà connu (5 tirs chacun, puis mort subite).
function psoWin(n, g) {
  if (n[0] <= 5 && n[1] <= 5) {
    if (g[0] > g[1] + (5 - n[1])) return 0;
    if (g[1] > g[0] + (5 - n[0])) return 1;
  }
  if (n[0] == n[1] && n[0] >= 5 && g[0] != g[1]) return g[0] > g[1] ? 0 : 1;
  return null;
}
// Match entre deux équipes de l'ordinateur : prolongation simulée, puis tirs au but simulés.
function koSim(M) {
  M.et = 1;
  for (let m = 92; m <= 110; m += 2) {
    M.min = m;
    tick(M);
    if (M.sc[0] != M.sc[1]) {
      M.gw = M.sc[0] > M.sc[1] ? 0 : 1;
      return;
    }
  }
  const T = [psoOrd(M.t[0]), psoOrd(M.t[1])],
    n = [0, 0],
    g = [0, 0];
  let w = null;
  for (let k = 0; w == null && k < 60; k++) {
    const s = k % 2,
      sh = T[s].ord[n[s] % T[s].ord.length],
      gk = T[1 - s].gk;
    if (Math.random() < Math.max(0.55, Math.min(0.92, 0.75 + ((sh ? sh.o : 70) - (gk ? gk.o : 70)) / 300))) g[s]++;
    n[s]++;
    w = psoWin(n, g);
  }
  M.gw = w ?? (Math.random() < 0.5 ? 0 : 1);
  M.pen = g;
}
// Résultat d'un tir : zone 0-5 (colonnes gauche, centre, droite ; ligne basse puis haute), q = qualité du tir (0 à 1), kc = colonne du plongeon du gardien.
function psoKick(sh, gk, z, q, kc) {
  const col = z % 3,
    row = z >= 3 ? 1 : 0,
    so = sh ? sh.o : 70,
    go = gk ? gk.o : 70;
  if (Math.random() < Math.max(0.02, 0.3 - q * 0.35 + (row ? 0.08 : 0) + (col != 1 ? 0.04 : 0) - (so - 70) / 400)) return 'miss';
  if (kc == col) {
    let sv = (row ? 0.42 : 0.66) * (1.2 - q * 0.55) + (go - so) / 250 + (col == 1 && !row ? 0.1 : 0);
    if (Math.random() < Math.max(0.08, Math.min(0.92, sv))) return 'save';
  }
  return 'goal';
}
function psoStart(M) {
  const A = psoOrd(M.t[0]),
    B = psoOrd(M.t[1]);
  M.pso = { o: [A.ord, B.ord], gk: [A.gk, B.gk], n: [0, 0], g: [0, 0], r: [[], []], turn: Math.random() < 0.5 ? 0 : 1, done: 0 };
  psoPhase(M);
}
function psoPhase(M) {
  const P = M.pso;
  P.ph = P.turn == M.t.indexOf(me()) ? 'aim' : 'dive';
  P.z = null;
  P.t0 = 0;
  P.last = null;
}
const psoSh = (P) => P.o[P.turn][P.n[P.turn] % P.o[P.turn].length];
// Choix de la zone visée par votre tireur, puis jauge de puissance.
function psoAim(z) {
  const P = V.m && V.m.pso;
  if (!P || P.ph != 'aim') return;
  P.z = z;
  P.ph = 'power';
  P.t0 = performance.now();
  render();
  psoGauge();
}
const psoP = (P) => (1 - Math.cos((2 * Math.PI * (performance.now() - P.t0)) / 1100)) / 2;
function psoGauge() {
  const P = V.m && V.m.pso;
  if (!P || P.ph != 'power') return;
  const c = document.getElementById('psoCur');
  if (c) c.style.left = psoP(P) * 100 + '%';
  requestAnimationFrame(psoGauge);
}
function psoShoot() {
  const M = V.m,
    P = M && M.pso;
  if (!P || P.ph != 'power') return;
  const p = psoP(P),
    q = Math.max(0, Math.min(1, 1 - Math.abs(p - 0.75) / 0.75)),
    sh = psoSh(P),
    gk = P.gk[1 - P.turn],
    col = P.z % 3,
    // Le gardien adverse lit plus ou moins bien le tir selon son niveau.
    pr = Math.max(0.25, Math.min(0.5, 0.33 + ((gk ? gk.o : 70) - (sh ? sh.o : 70)) / 300 + (q < 0.4 ? 0.1 : 0))),
    kc = Math.random() < pr ? col : [0, 1, 2].filter((c) => c != col)[Math.random() < 0.5 ? 0 : 1];
  psoRes(M, psoKick(sh, gk, P.z, q, kc), P.z, kc, q);
}
// Votre gardien plonge : gauche (0), centre (1) ou droite (2).
function psoDive(kc) {
  const M = V.m,
    P = M && M.pso;
  if (!P || P.ph != 'dive') return;
  const sh = psoSh(P),
    gk = P.gk[1 - P.turn],
    r = Math.random(),
    z = (r < 0.36 ? 0 : r < 0.64 ? 1 : 2) + (Math.random() < 0.35 ? 3 : 0),
    q = Math.max(0.2, Math.min(1, 0.45 + ((sh ? sh.o : 70) - 60) / 90 + Math.random() * 0.3));
  psoRes(M, psoKick(sh, gk, z, q, kc), z, kc, q);
}
function psoRes(M, out, z, kc, q) {
  const P = M.pso,
    s = P.turn,
    sh = psoSh(P);
  P.last = { s, out, z, kc, q, n: sh ? sh.n : '', gk: P.gk[1 - s] ? P.gk[1 - s].n : '' };
  P.r[s].push(out == 'goal');
  if (out == 'goal') P.g[s]++;
  P.n[s]++;
  P.ph = 'show';
  P.w = psoWin(P.n, P.g);
  M.lg.push(`🎯 ${P.last.n} (${M.t[s].name}) : ${out == 'goal' ? 'goal' : out == 'save' ? 'saved by ' + P.last.gk : z >= 3 ? 'over the bar' : 'wide'} · ${P.g[0]}-${P.g[1]}`);
  try {
    sfx(out == 'goal' ? 'goal' : 'whistle');
  } catch (e) {}
  render();
  setTimeout(() => {
    const e = document.getElementById('psoG');
    if (e) e.classList.add('go');
  }, 40);
}
function psoNext() {
  const M = V.m,
    P = M && M.pso;
  if (!P || P.ph != 'show') return;
  if (P.w != null) {
    P.done = 1;
    M.gw = P.w;
    M.pen = P.g.slice();
    M.lg.push(`🏆 <b>${M.t[P.w].name}</b> wins the penalty shootout ${P.g[0]}-${P.g[1]}`);
    S.cup.next.push(cupWin(M));
    M.done = 1;
    tacRestore(M);
    mailFlush();
    save();
    if (MAN.on()) MAN.fin();
    return render();
  }
  P.turn = 1 - P.turn;
  psoPhase(M);
  render();
}
// Écran de la séance de tirs au but.
function psoBox() {
  const M = V.m,
    P = M && M.pso;
  if (!P || P.done || V.tab != 'match' || V.menu) return '';
  if (MAN.on() && MAN.busy()) {
    setTimeout(render, 400);
    return '';
  }
  const hs = M.t.indexOf(me()),
    sh = psoSh(P),
    L = P.last,
    dots = (i) => Array.from({ length: Math.max(5, P.n[i]) }, (_, k) => `<i class="${k < P.r[i].length ? (P.r[i][k] ? 'ok' : 'ko') : ''}"></i>`).join(''),
    X = ['18%', '50%', '82%'],
    Y = ['74%', '30%'],
    bx = L ? (L.out == 'miss' && L.z < 3 ? (L.z % 3 == 0 ? '-6%' : L.z % 3 == 2 ? '106%' : '64%') : X[L.z % 3]) : '50%',
    by = L ? (L.out == 'miss' && L.z >= 3 ? '-14%' : Y[L.z >= 3 ? 1 : 0]) : '118%',
    kx = L ? ['-34%', '0%', '34%'][L.kc] : '0%',
    shooting = P.turn == hs;
  let ctl = '';
  if (P.ph == 'aim') ctl = `<div class="mu">Choose where to shoot by tapping a zone of the goal.</div>`;
  else if (P.ph == 'power')
    ctl = `<div class="psgw"><div class="psga"><span class="psgz"></span><i id="psoCur"></i></div></div><button class="p" onclick="psoShoot()">Shoot!</button><div class="mu">Stop the gauge in the green zone (Space or Enter).</div>`;
  else if (P.ph == 'dive')
    ctl = `<div class="mu">${sh ? sh.n : 'The taker'} runs up: where does your goalkeeper dive?</div><div class="ctl" style="justify-content:center"><button onclick="psoDive(0)">← Left</button><button onclick="psoDive(1)">Centre</button><button onclick="psoDive(2)">Right →</button></div>`;
  else
    ctl = `<div class="psr ${L.out}">${L.out == 'goal' ? `GOAL by ${L.n} !` : L.out == 'save' ? `Saved by ${L.gk} !` : `${L.n} shoots ${L.z >= 3 ? 'over the bar' : 'wide'} !`}</div>${P.w != null ? `<div><b>${M.t[P.w].name}</b> wins the shootout ${P.g[0]}-${P.g[1]} !</div>` : ''}<button class="p" onclick="psoNext()">${P.w != null ? 'Finish the match' : 'Next kick'}</button>`;
  const zones = P.ph == 'aim' ? `<div class="psz">${[3, 4, 5, 0, 1, 2].map((z) => `<button onclick="psoAim(${z})" aria-label="Zone ${z + 1}"></button>`).join('')}</div>` : P.ph == 'power' ? `<div class="psz sel">${[3, 4, 5, 0, 1, 2].map((z) => `<span class="${z == P.z ? 'on' : ''}"></span>`).join('')}</div>` : '';
  return `<div class="mo pso"><div class="card psc"><div class="psh"><b>Penalty shootout</b>${hp('pso')}<span class="mu">${P.n[0] + P.n[1] >= 10 ? 'Sudden death' : 'Best of 5 kicks'}</span></div>
<div class="pss"><div><b>${M.t[0].name}</b><div class="psd">${dots(0)}</div></div><div class="psn">${P.g[0]} - ${P.g[1]}</div><div><b>${M.t[1].name}</b><div class="psd">${dots(1)}</div></div></div>
<div class="mu" style="text-align:center">${P.ph == 'show' ? '' : `Taker: <b>${sh ? sh.n : ''}</b> (${M.t[P.turn].name}) · goalkeeper: <b>${P.gk[1 - P.turn] ? P.gk[1 - P.turn].n : ''}</b>${shooting ? '' : ' (yours)'}`}</div>
<div class="psg${P.ph == 'show' ? '' : ' go'}" id="psoG" style="--bx:${bx};--by:${by};--kx:${kx}"><div class="psn2"></div>${zones}<div class="psk${L && L.out == 'save' ? ' sv' : ''}"></div><div class="psb"></div></div>
<div class="psi">${ctl}</div></div></div>`;
}
// Raccourcis clavier pendant la séance.
addEventListener('keydown', (e) => {
  const P = V && V.m && V.m.pso;
  if (!P || P.done || V.tab != 'match') return;
  if (P.ph == 'power' && (e.code == 'Space' || e.code == 'Enter')) {
    e.preventDefault();
    psoShoot();
  } else if (P.ph == 'show' && (e.code == 'Space' || e.code == 'Enter')) {
    e.preventDefault();
    psoNext();
  } else if (P.ph == 'dive' && ['ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
    psoDive({ ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[e.code]);
  }
});
// Fait avancer le tableau de la Cup d'un tour.
function cupAdvance() {
  const n = S.cup.next;
  S.cup.q = n;
  if (n.length == 1) {
    S.cup.champ = n[0];
    const e = (S.pal || []).find((x) => x.s == S.season);
    if (e) e.cup = S.teams[n[0]].name;
    if (n[0] == S.t) {
      tx('Bonuses', S.ctx == 'C' ? 3000 : 2000);
      S.ach = S.ach || {};
      if (S.ctx == 'C') {
        S.titles = (S.titles || 0) + 1;
        if (!S.ach.cupC) {
          S.ach.cupC = 1;
          mail('🏆 Achievement: Galactik Cup champions', 'Your national team wins the Galactik Cup.');
        }
      } else if (!S.ach.cup) {
        S.ach.cup = 1;
        mail('🏆 Achievement: Cup in the bag', 'You win the League Cup.');
      }
    }
  } else cupRound();
}
// Bouton « Continuer » après un match : enregistre, passe au tour suivant, sauvegarde
// automatiquement.
function cont() {
  const c = V.m.cup;
  V.m = null;
  V.tab = 'mail'; // pour le moment, « Continuer » ramène à la messagerie
  if (S.pcw) {
    const w = S.pcw;
    S.pcw = null;
    pcOpen('post', w.o, w.k, w.sc, w.f);
  }
  if (c) {
    cupAdvance();
    if (!V.m) V.tab = 'table';
  }
  // Dernier match de la saison : on va directement sur la page Championnat.
  if (!V.m && S.md >= S.fx.length && !nextEv()) V.tab = 'table';
  save();
  autosave();
  render();
}
// Affiche le tableau de la phase finale de la Cup.
function cupView() {
  const c = S.cup;
  return c
    ? `<div class="card"><b>🏆 ${S.ctx == 'C' ? 'Cup knockout stage (quarter-finals, semi-finals, final)' : 'League Cup'}</b>${c.champ != null ? `<br>Winner: <b>${S.teams[c.champ].name}</b>` : ''}${c.res.map((r) => `<div class="mu">${r}</div>`).join('')}</div>`
    : '';
}

// ======================================================================
// ÉDITEUR DE MODS (équipes, joueurs, couleurs)
// ======================================================================
// Raccourci : lit la valeur d'un champ de formulaire.
const gv = (id) => document.getElementById(id).value,
  sv = () => {
    try {
      localStorage.setItem('gmmod', JSON.stringify(MOD));
    } catch (e) {}
  };
// Mémorise les champs du formulaire de l'éditeur avant de redessiner.
function snap() {
  V.fv = {
    n: gv('en'),
    e: gv('ee'),
    l: +gv('el') || 10,
    k: gv('ek'),
    fn: gv('efn'),
    fd: gv('efd'),
    c1: gv('ec1') || (V.fv && V.fv.c1),
    c2: gv('ec2') || (V.fv && V.fv.c2),
  };
}
// Couleurs prédéfinies proposées dans l'éditeur.
const PRE = [
  ['#d71921', '#ffffff', 'Red'],
  ['#1d506e', '#c9f7f6', 'Ocean'],
  ['#0fa882', '#e4338f', 'Jade'],
  ['#5b2fc9', '#ffb703', 'Purple'],
  ['#f5f75b', '#8c2e22', 'Sun'],
  ['#110cd9', '#f68c03', 'Electric'],
  ['#566a44', '#6942ac', 'Moss'],
  ['#07242e', '#ceb524', 'Black gold'],
  ['#e0457b', '#2b2d42', 'Pink'],
  ['#ff6b35', '#1a1a2e', 'Orange'],
  ['#2ec4b6', '#ff9f1c', 'Lagoon'],
  ['#8d99ae', '#ef233c', 'Steel'],
];
// Applique une paire de couleurs prédéfinie.
function setC(a, b) {
  snap();
  V.fv.c1 = a;
  V.fv.c2 = b;
  render();
}
// Met à jour l'aperçu des couleurs.
function pvUp() {
  const a = gv('ec1'),
    b = gv('ec2'),
    e = document.getElementById('pv');
  if (!e) return;
  const t = palette([a, b]);
  for (const k in t) e.style.setProperty(k, t[k]);
  const w = document.getElementById('pw');
  if (w) w.innerHTML = colWarn(a, document.getElementById('en') ? gv('en') : '');
}
// Avertit si les couleurs choisies ressemblent trop à celles d'une autre équipe.
function colWarn(c, nm) {
  const A = hx(c);
  let best = null;
  Object.entries(PAL).forEach(([k, v]) => {
    if (k == nm) return;
    const B = hx(v[0]),
      d = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    if (!best || d < best[0]) best = [d, k];
  });
  return best && best[0] < 60
    ? `⚠ This colour looks like the one of ${best[1]}: choose a more distinct one so they are easy to tell apart.`
    : '✓ Colour clearly distinct from the other teams.';
}
// Ouvre une équipe dans l'éditeur.
function edT(i) {
  V.et = i;
  V.fv = null;
  const t = T[i];
  V.ep = t && X[t[0]] ? X[t[0]].map((p) => ({ ...p })) : [];
  V.ek = t ? FX[t[0]].k : 'smog';
  render();
}
// Page « Éditeur de mods ».
function edView() {
  const i = V.et,
    t = i >= 0 ? T[i] : null;
  let h =
    '<h1>🛠️ Mod editor</h1><div class="ctl"><button class="p" onclick="if(S)autosave();V.ed=0;S=null;save();render()">▶ Play with this mod</button></div><p class="mu">Changes apply to a new game. A team with fewer than 11 players receives a generated squad.</p>';
  if (i == null || i == undefined)
    return (
      h +
      '<h2>Teams</h2><div class="card">' +
      T.map(
        (t, j) =>
          `<div class="row"><span class="nm">${t[2]} ${t[0]}${ft(t[0])} <span class="mu">lvl ${t[1]}${X[t[0]] ? ' · ' + X[t[0]].length + ' players' : ''}${FMOD.some((m) => m.name == t[0]) ? ' · 📁 mod file' : ''}</span></span><button onclick="edT(${j})">Edit</button></div>`,
      ).join('') +
      '<button style="margin-top:8px" onclick="edT(-1)">+ New team</button></div><h2>📁 “mods” folder</h2><div class="card"><div class="mu">Each .json file placed in the <b>mods</b> folder (and listed in <b>mods/index.json</b>) brings its teams: they appear in the club choice of a new career. The game must be opened from its link (not from a local file).</div>' +
      (FMN.length ? FMN.map(([f, n]) => `<div class="row"><span class="nm">📄 ${f} <span class="mu">${n < 0 ? 'illisible' : n + ' team' + (n > 1 ? 's' : '')}</span></span></div>`).join('') : '<div class="mu" style="margin-top:6px">No mod file loaded.</div>') +
      '</div><h2>Transfer my teams</h2><div class="card"><div class="mu">Export your teams to a file, then import that file on any device (PC, tablet, mobile): the teams are added to those already there, without erasing anything. A team with the same name is replaced.</div><div class="ctl" style="margin-top:8px"><button onclick="modDl()">⬇ Export my teams</button><button class="p" onclick="gv(\'mif\').click()">📂 Import a teams file</button><input type="file" id="mif" accept=".json,application/json" style="display:none" onchange="modImp(this)" aria-label="Import a teams file"></div><span class="mu">' + (V.note || '') + '</span><div class="ctl" style="margin-top:8px"><button onclick="MOD={teams:[]};sv();applyMod();render()">Reset my teams</button></div></div><button onclick="V.ed=0;render()">Back</button>'
    );
  const f = t ? FX[t[0]] : BR.smog,
    q = V.fv || {
      n: t ? t[0] : '',
      e: t ? t[2] : '🏟️',
      l: t ? t[1] : 10,
      k: V.ek,
      fn: f.n,
      fd: f.d,
      c1: (PAL[t ? t[0] : ''] || [])[0] || '#4b3fd9',
      c2: (PAL[t ? t[0] : ''] || [])[1] || '#ffb703',
    };
  return (
    h +
    `<div class="card"><div class="ctl"><input id="en" placeholder="Team name" value="${q.n}" ${t ? 'readonly' : ''}><input id="ee" type="hidden" value="${String(q.e).replace(/⟦/g, '&#10214;')}"><label>Level <input id="el" type="number" min="1" max="20" value="${q.l}" style="width:60px"></label></div><div class="ctl" style="margin-top:8px"><label>Flux <select id="ek" onchange="snap();V.fv.fn=BR[V.fv.k].n;V.fv.fd=BR[V.fv.k].d;render()">${Object.keys(
      BR,
    )
      .map((k) => `<option value="${k}" ${k == q.k ? 'selected' : ''}>${BR[k].n}</option>`)
      .join(
        '',
      )}</select></label></div><div class="ctl" style="margin-top:8px"><input id="efn" placeholder="Flux name" value="${q.fn}"><input id="efd" placeholder="Description" style="flex:1" value="${q.fd}"></div></div><h2>Crest ${hp('ed_em')}</h2><div class="card">${crEd(q)}</div><h2>Team colours</h2><div class="card"><div class="ctl"><label>Primary <input id="ec1" type="color" value="${q.c1}" oninput="pvUp()" onchange="snap();render()" style="width:54px;height:38px;padding:2px"></label><label>Secondary <input id="ec2" type="color" value="${q.c2}" oninput="pvUp()" onchange="snap();render()" style="width:54px;height:38px;padding:2px"></label>${hp('col')}</div><div class="ctl" style="margin-top:8px">${PRE.map(([a, b, n]) => `<button title="${n}" onclick="setC('${a}','${b}')" style="padding:4px 8px;display:flex;align-items:center;gap:4px"><i style="width:16px;height:16px;border-radius:50%;background:${a};border:2px solid #fff;display:inline-block"></i><i style="width:16px;height:16px;border-radius:50%;background:${b};border:2px solid #fff;display:inline-block;margin-left:-8px"></i><span style="font-size:12px">${n}</span></button>`).join('')}</div><div id="pv" style="${Object.entries(
      palette([q.c1, q.c2]),
    )
      .map(([k, v]) => k + ':' + v)
      .join(
        ';',
      )};margin-top:10px;background:var(--bg);border:3px solid var(--ac);border-radius:16px;padding:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;color:var(--tx)"><span style="background:var(--sb);padding:6px 12px;border-radius:10px;border:2px solid var(--bd)">${q.e} ${q.n || 'Your team'}</span><span style="background:var(--card);padding:6px 12px;border-radius:10px;border:2px solid var(--bd)">Card</span><span style="background:var(--ac);color:var(--onac);padding:6px 14px;border-radius:99px;font-weight:700">Button</span><span style="background:var(--ac2);color:var(--onac2);padding:6px 14px;border-radius:99px;font-weight:700">Accent 2</span><span style="color:var(--mu)">Secondary text</span></div><div id="pw" class="mu" style="margin-top:6px">${colWarn(q.c1, q.n)}</div></div><h2>Players (${V.ep.length})</h2><div class="card">` +
    vwBtn() +
    '<div class="pg">' +
    fl(V.ep.map((p, j) => [p, j]))
      .map(([p, j]) =>
        pc(
          p,
          '',
          `prof('ed',${j})`,
          `<div><button style="padding:0 6px" onclick="event.stopPropagation();snap();V.ep.splice(${j},1);render()">✕</button></div>`,
        ),
      )
      .join('') +
    '</div>' +
    `<div class="ctl" style="margin-top:8px"><input id="pn" placeholder="Nom"><select id="pp">${POS.map((p) => `<option>${p}</option>`).join('')}</select><input id="po" type="number" value="65" style="width:64px"><button onclick="addP()">+ Add</button><button onclick="genP()">Generate 12</button></div></div><div class="ctl"><button class="p" onclick="saveT()">Save</button><button onclick="V.et=null;render()">Back</button>${t ? '<button onclick="delT()">Delete / reset</button>' : ''}</div>`
  );
}
// Ajoute un joueur à l'équipe en cours d'édition.
function addP() {
  snap();
  const n = gv('pn').trim();
  if (n) V.ep.push({ n, p: gv('pp'), o: Math.max(30, Math.min(95, +gv('po') || 60)), f: 50 });
  render();
}
// Génère des joueurs automatiquement.
function genP() {
  snap();
  const l = V.fv.l,
    r = Math.random,
    A = ['Kael', 'Nyra', 'Zane', 'Orin', 'Juno', 'Rex', 'Mira', 'Tovi', 'Wren', 'Nova'],
    B = ['Voss', 'Korr', 'Nyx', 'Reyes', 'Storm', 'Fenn', 'Kell', 'Doyle', 'Vireth', 'Kandor'];
  V.ep = [];
  [
    ['GK', 2],
    ['DEF', 3],
    ['MID', 4],
    ['ATT', 3],
  ].forEach(([p, k]) => {
    for (let j = 0; j < k; j++)
      V.ep.push({
        ...nomNG(
          '', // équipe de mod : planète inconnue, langue au hasard
          new Set(
            V.ep
              .map((x) => x.n)
              .concat(
                Object.values(X)
                  .flat()
                  .map((x) => x.n),
              ),
          ),
        ),
        p,
        o: Math.round(44 + l * 1.4 + r() * 10),
        f: (30 + r() * 60) | 0,
      });
  });
  render();
}
// Enregistre l'équipe éditée.
function saveT() {
  snap();
  const q = V.fv;
  if (!q.n.trim()) return;
  const m = {
    name: q.n.trim(),
    em: q.e,
    l: Math.max(1, Math.min(20, q.l)),
    k: q.k,
    fn: q.fn,
    fd: q.fd,
    c1: q.c1,
    c2: q.c2,
    pl: V.ep,
  };
  MOD.teams = MOD.teams.filter((x) => x.name != m.name).concat([m]);
  sv();
  applyMod();
  V.et = null;
  render();
}
// Supprime l'équipe éditée.
function delT() {
  const n = T[V.et][0];
  MOD.teams = MOD.teams.filter((x) => x.name != n);
  sv();
  applyMod();
  V.et = null;
  render();
}
// Importe un mod au format JSON.
// Invente un nom de joueur qui n'existe pas encore.
function uname(U, A, B) {
  let n,
    k = 0;
  do n = A[(Math.random() * A.length) | 0] + ' ' + B[(Math.random() * B.length) | 0];
  while (U.has(n) && k++ < 60);
  U.add(n);
  return n;
}

// ======================================================================
// COURRIER, OBJECTIFS ET FIN DE SAISON
// ======================================================================
// AJOUTE UN COURRIER dans la boîte de réception : mail(titre, texte, actions). Affiche aussi une
// notification.
function mail(t, b, a) {
  // Pendant un match en direct (avant le coup de sifflet final), les mails sont mis en attente (S.mq) et livrés juste après.
// Les mails créés par la fin de match elle-même (interviews, presse…) partent tout de suite.
  if (S && V.m && !V.m.done && (V.m.min < 90 || V.m.et) && !V.m.ab) {
    (S.mq = S.mq || []).push({ t, b, a: a || null, d: S.md + 1, dt: S.day || 0 });
    return;
  }
  mailNow(t, b, a);
}
// Dépose réellement le courrier dans la boîte de réception (avec notification et son).
function mailNow(t, b, a, d, dt) {
  try {
    ntf(
      /^Level \d+ manager/.test(t)
        ? { i: 'star', l: 'Manager', t: t, s: 'A skill point is available', tp: 'k', go: 'car' }
        : { i: 'mail', l: 'New mail', t: t, s: 'Inbox', tp: 'm', go: 'mail' },
    );
  } catch (e) {}
  sfxD('mail', 500);
  S.mail.unshift({ d: d || S.md + 1, t, b, a: a || null, u: 1, dt: dt != null ? dt : S.day || 0, f: snd(t, b) });
  if (S.mail.length > 80) S.mail.length = 80;
}
// Livre les mails mis en attente pendant le match (à appeler quand le match est terminé).
function mailFlush() {
  if (!S || !S.mq || !S.mq.length || (V.m && !V.m.done)) return;
  const q = S.mq;
  S.mq = [];
  q.forEach((m) => mailNow(m.t, m.b, m.a, m.d, m.dt));
}
// Retire un joueur de l'équipe (en gardant la composition cohérente).
function rmP(t, p) {
  V.sel = null;
  const nm = t.lu.map((x) => t.sq[x].n);
  t.sq.splice(t.sq.indexOf(p), 1);
  t.lu = nm.map((n) => t.sq.findIndex((q) => q.n == n));
  if (t.lu.includes(-1)) autoLU(t);
}
// Mail de bienvenue du début de partie.
function welcome(ti) {
  const u = S.teams[ti],
    lvl = (t) => (T.find((x) => x[0] == t.name) || [0, 10])[1],
    rk = grpOf(u)
      .map(lvl)
      .sort((a, b) => b - a)
      .indexOf(lvl(u)) + 1;
  // Objectif : selon la force du club dans sa division (jamais plus bas que la 7e place, hors zone de descente).
  S.obj = Math.min(7, Math.max(2, rk + 1));
  mail(
    'Welcome as head of ' + S.teams[ti].name,
    'Odile Marchand, chair of the board, welcomes you.\n\nBoard objectives for this season:\n• League position: ' +
      obRk() +
      ' (bonus of 1.5 M).' +
      obTxt() +
      '\n\nStarting budget: 5.0 M. Check Tactics, the Market and the Calendar.',
  );
}
// Mail qui annonce de nouvelles offres de sponsors.
function sponsor() {
  mail(
    'New sponsor offers',
    'Sponsors are waiting for you: check the Manage tab to sign up to 3 contracts.',
  );
}
/* ===== TIRAGE DES POULES DE LA GALACTIK CUP =====
   7 jours avant le premier match de Cup : invitation si le joueur choisi pour le tirage est dans la sélection du joueur.
   3 jours avant : mail de Callie Mystic avec le tirage des poules.
   Le tirage est fait par le joueur le plus souvent homme du match de la Cup la saison précédente
   (saison 1 : un joueur tiré au sort). Si l'invitation est refusée, c'est le suivant du classement qui tire. */
const CDR_INV = 7,
  CDR_MAIL = 3;
// Monde de la Cup (la partie elle-même en mode Coupe, ou la moitié « Cup » en mode Ligue + Coupe).
const cupW = () => (S.mode == 'C' ? S : S.mode == 'D' && S.alt ? (S.ctx == 'C' ? S : S.alt) : null);
// Retrouve un joueur (et son équipe) dans les sélections de la Cup.
function cdrFind(n, W) {
  for (const t of W.teams) {
    const p = (t.sq || []).find((x) => x && x.n == n);
    if (p) return [p, t];
  }
  return null;
}
// Liste des joueurs pouvant faire le tirage, dans l'ordre.
function cdrList(W) {
  const R = (S.cupMM || []).filter((x) => x.s == S.season - 1 && cdrFind(x.n, W)).map((x) => ({ ...x, r: 1 }));
  if (R.length) return R;
  const all = [];
  W.teams.forEach((t) => (t.sq || []).filter(Boolean).forEach((p) => all.push({ n: p.n, tm: t.name, r: 0 })));
  for (let i = all.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, 10);
}
// Appelé chaque jour : envoie l'invitation puis le mail du tirage au bon moment.
function cdrTick() {
  try {
    const W = cupW();
    if (!W || !W.teams || W.md > 0) return;
    const d0 = dOf('C', 0),
      my = W.teams[W.t];
    let C = S.cdr && S.cdr.s == S.season ? S.cdr : null;
    if (!C && S.day >= d0 - CDR_INV) {
      C = S.cdr = { s: S.season, c: cdrList(W), i: 0, st: 'ok' };
      const x = C.c[0],
        f = x && cdrFind(x.n, W);
      if (f && f[1] === my) {
        C.st = 'inv';
        mail(
          'Galactik Cup: invitation to the group draw',
          `The Galactik Cup committee is pleased to invite ${x.n} to make the group draw, ` +
            (x.r ? `as the player most often named player of the match at the last Galactik Cup (${x.mm} times). ` : 'drawn by lot for this first edition. ') +
            `The ceremony will take place in 4 days, in front of the whole galaxy.

Do you agree to send your player? If he goes, his morale and your national team's image will benefit. Otherwise, the next player will be invited.`,
          [
            [`Send ${x.n} at the draw`, 'cdy'],
            ['Decline the invitation', 'cdn'],
          ],
        );
      }
    }
    if (C && C.st != 'done' && S.day >= d0 - CDR_MAIL) {
      if (C.st == 'inv') C.i = 1; // invitation restée sans réponse : le suivant tire
      C.st = 'done';
      cdrMail(W);
    }
  } catch (e) {}
}
// Réponse à l'invitation.
function actCdr(i, j) {
  const m = S.mail[i],
    a = m.a[j],
    C = S.cdr,
    W = cupW();
  if (!C || !W) {
    m.a = null;
    return render();
  }
  const x = C.c[0],
    f = cdrFind(x.n, W);
  if (a[1] == 'cdy' && f) {
    const p = f[0];
    p.mo = Math.min(100, (p.mo ?? 60) + 15);
    S.conf = Math.min(100, (S.conf || 0) + 3);
    tx('Image bonus (Cup draw)', 500);
    C.st = 'acc';
    C.acc = 1;
    m.b += `

→ ${x.n} will make the draw. Bonus: morale +15 for ${x.n}, board confidence +3, image bonus of 500 k.`;
  } else {
    C.i = 1;
    C.st = 'dec';
    const nx = C.c[1];
    m.b += `

→ Invitation declined. ${nx ? nx.n + ' (' + nx.tm + ') will make the draw in his place.' : 'Another player will make the draw.'}`;
  }
  m.a = null;
  save();
  render();
}
// Mail de Callie Mystic : le tirage des poules.
function cdrMail(W) {
  const C = S.cdr,
    x = C.c[C.i] || C.c[0] || { n: 'a former champion', tm: '', r: 0 },
    my = W.teams[W.t],
    G = [0, 1, 2, 3].map((g) => W.teams.filter((t) => t.g === g)),
    mg = my.g,
    opp = (G[mg] || []).filter((t) => t !== my).map((t) => t.name),
    k0 = (W.fx || []).findIndex((R) => R.some((r) => r.includes(W.t))),
    pr = k0 >= 0 ? W.fx[k0].find((r) => r.includes(W.t)) : null,
    first = pr ? W.teams[pr[0] == W.t ? pr[1] : pr[0]].name : '',
    dd = k0 >= 0 ? dOf('C', k0) - S.day : 0;
  const who =
    C.i == 0 && C.acc
      ? `It was your player, ${x.n}, who had the honour of drawing the balls`
      : `It was ${x.n}${x.tm ? ' (' + x.tm + ')' : ''} who had the honour of drawing the balls`;
  const why = x.r ? `, as the player most often named player of the match at the last Galactik Cup (${x.mm} times)` : C.i > 0 ? ', in place of the invited player' : ', drawn by lot from all the Cup players for this first edition';
  mail(
    'Galactik Cup: the group draw',
    `Hello! Callie Mystic here, live from the Galactik Cup draw ceremony. ${who}${why}.

` +
      G.map((a, g) => `Group ${GN[g]} : ${a.map((t) => t.name).join(', ')}`).join('\n') +
      `

Your national team, ${my.name}, is in group ${GN[mg]}` +
      (opp.length ? `, with ${opp.slice(0, -1).join(', ')}${opp.length > 1 ? ' and ' : ''}${opp[opp.length - 1]}` : '') +
      `.` +
      (first ? ` Your first match will be in ${dd} days, against ${first}.` : '') +
      `

The programme: group stage (the top two of each group qualify), then quarter-finals, semi-finals and final. Good luck!`,
  );
}
// Réponse du joueur à un mail avec choix.
function act(i, j) {
  const m = S.mail[i],
    a = m.a[j];
  if (a[1] == 'qa' || a[1] == 'qr') return qAct(i, j);
  if (a[1] == 'br' || a[1] == 'nb') return actEv(i, j);
  if (String(a[1]).startsWith('of')) return actOf(i, j);
  if (a[1] == 'mo' || a[1] == 'no2') return actMo(i, j);
  if (a[1] == 'md') return actMd(i, j);
  if (a[1] == 'pz') return actPz(i, j);
  if (a[1] == 'cdy' || a[1] == 'cdn') return actCdr(i, j);
  m.b += a[1] == 'sp' ? '\n\n→ Offer accepted (+' + a[2] + '/match).' : '\n\n→ Offer declined.';
  if (a[1] == 'sp') S.sp = a[2];
  m.a = null;
  save();
  render();
}
// APRÈS CHAQUE MATCH DU JOUEUR : moral, carrière, expérience de manager, historique de trésorerie.
function report(M) {
  moral(M);
  career(M);
  qCheck(M);
  skTick(M);
  S.fh.push(S.cash);
  if (S.cash < 0) S.conf = Math.max(0, S.conf - 2);
  // Contrats : durée plafonnée à celle du contrat signé (10 matchs, 1 ou 2 saisons), jamais de remontée.
  S.sps.forEach((s) => {
    const m = +s.m > 0 ? +s.m : seasonM();
    s.m = m;
    s.left = Math.min(m, Math.floor(+s.left || 0)) - 1;
  });
  S.sps
    .filter((s) => s.left <= 0)
    .forEach((s) => mail('Sponsorship contract ended', s.n + ' does not renew its contract.'));
  S.sps = S.sps.filter((s) => s.left > 0);
  const i = M.t.indexOf(me()),
    g = M.sc[i],
    c = M.sc[1 - i],
    o = M.t[1 - i].name,
    k = g > c ? 'V' : g < c ? 'D' : 'N';
  S.conf = Math.max(
    skV('r4') ? 10 : 0,
    Math.min(100, S.conf + (k == 'V' ? 3 + skV('r3') + mgb('cw') : k == 'D' ? -3 + skV('r1') : 0)),
  );
  S.form += k;
  const f = S.form.slice(-3);
  if (f == 'DDD') mail('The board is worried', 'Three defeats in a row. A reaction is expected.');
  if (f == 'VVV') mail('Congratulations from the board', 'Three wins in a row: confidence is growing.');
  if (g - c >= 3)
    mail('Press: masterclass against ' + o, 'Win ' + g + '-' + c + '. The fans are delighted.');
  if (c - g >= 3) mail('Press: rout against ' + o, 'Defeat ' + g + '-' + c + '. The press is harsh.');
  {
    const fs = S.cash < 0 ? 2 : S.cash < 300 ? 1 : 0;
    if (fs > (S.fa || 0))
      mail(
        fs == 2 ? 'Financial alert: negative cash' : 'Financial alert',
        fs == 2
          ? 'Manager,\n\nThe club\'s accounts are in the red (' +
              money(S.cash) +
              '). Wages exceed income: sell players, renegotiate your sponsors or cut your spending before the board gets worried.'
          : 'Cash is low (' + money(S.cash) + ').',
      );
    S.fa = fs;
  }
  mdPost(k, g, c, o, pcFacts(M));
  if (S.md >= S.fx.length) seasonEnd();
}
// FIN DE SAISON : vieillissement, contrats, titres, objectifs, nouvelle saison.
function seasonEnd() {
  // Ligue : stade et budget mesurés juste après le dernier match (licence), partie perdue si budget négatif.
  if (S.ctx != 'C') {
    S.lsn = { st: S.st, cash: S.cash, sn: S.season };
    if (S.cash < 0) S.lost = 1;
    lgSeasonEnd();
  }
  skXp(40);
  // Galactik Cartes : booster The Legends de fin de saison.
  if (typeof tcgSeason == 'function') tcgSeason();
  [S.teams, S.alt && S.alt.teams].forEach((a) =>
    (a || []).forEach((t) =>
      t.sq.forEach((p) => {
        p.yt = 0;
      }),
    ),
  );
  obEval();
  if (skV('c4')) tx('Bonuses', 1000);
  const rk = stdg(grpOf(me())).indexOf(me()) + 1,
    ok = rk <= S.obj;
  mail(
    S.ctx == 'C' ? 'Group stage review' : 'Season review',
    (S.ctx == 'C' ? 'Position in your group: ' : 'Final position: ') +
      rk +
      ' (objective: top ' +
      S.obj +
      '). ' +
      (ok ? 'Objective achieved, bonus of 1.5 M.' : 'Objective missed: the board is disappointed.'),
  );
  if (ok) {
    tx('Bonuses', Math.round(1500 * (skV('r4') ? 1.25 : 1)));
    S.conf = Math.min(100, S.conf + 10);
    skXp(60);
  } else S.conf = Math.max(0, S.conf - 10);
}
// Fin de saison : passage de l'académie à l'équipe première.
function youth() {
  acYear();
}
// Page « Calendrier » : tous les matchs de la saison.
// ======================================================================
// CALENDRIER : vue mensuelle (bandeau des prochains matchs, grille Lundi–Dimanche, liste du mois).
// Les matchs viennent de S.fx (et S.alt.fx en mode « Les deux ») ; les dates de dOf().
// ======================================================================
const CALM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CALD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Jour du jeu (0 = 1er août de la saison) → date réelle.
const calDate = (n) => new Date(Date.UTC(2026 + (S.season || 1) - 1, 7, 1 + n));
const calDay = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(2026 + (S.season || 1) - 1, 7, 1)) / 864e5);
// Trois lettres pour désigner un club (ex. « Comet » → VEG).
const calAb = (n) => {
  const w = String(n)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z ]/g, '')
    .split(' ')
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)[0] || '';
  return w.slice(0, 3).toUpperCase();
};
// Tous les matchs de votre équipe pour la saison : { c, k, day, h, opp, played, my, op }.
function calList() {
  const o = [],
    srcs = [[S.ctx, S]];
  if (S.mode == 'D' && S.alt) srcs.push([S.ctx == 'C' ? 'L' : 'C', S.alt]);
  for (const [c, D] of srcs)
    (D.fx || []).forEach((r, k) => {
      const m = r.find(([a, b]) => a == D.t || b == D.t);
      if (!m) return;
      const h = m[0] == D.t,
        played = k < D.md,
        z = played ? (D.hist[k] || []).find((q) => q[0] == m[0] && q[1] == m[1]) : null;
      o.push({ rp: (D.mrp || {})[k], c, k, day: dOf(c, k), h, opp: D.teams[h ? m[1] : m[0]], played, my: z ? (h ? z[2] : z[3]) : null, op: z ? (h ? z[3] : z[2]) : null });
    });
  // Soirées du mode annexe (une fois débloqué) : un duel par tour, 3 tours par tournoi.
  if (NBU()) {
    const n = nbS(),
      RN = ['Quarter-final', 'Semi-final', 'Final'];
    for (let k = 0; k < 6; k++) o.push({ c: 'N', k, day: dN(k), h: null, opp: { em: '🌑', name: RN[k % 3] }, played: k < n.k, my: null, op: null });
  }
  return o.sort((a, b) => a.day - b.day);
}
const calCmp = (c) => (c == 'N' ? NB : c == 'C' ? 'Galactik Cup' : 'Galactik League');
const calRes = (e) => {
  if (e.my == null) return '';
  const k = e.my > e.op ? 'w' : e.my < e.op ? 'l' : 'd';
  return `<span class="cr ${k}">${e.my}-${e.op}</span>`;
};
function calGo(d) {
  V.cm = (V.cm ?? calMonth0()) + d;
  render();
}
function calToday() {
  V.cm = calMonth0();
  render();
}
function calMonth0() {
  const d = calDate(S.day || 0);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}
function calView() {
  const L = calList(),
    cm = V.cm ?? calMonth0(),
    y = Math.floor(cm / 12),
    mo = cm % 12,
    by = {};
  L.forEach((e) => (by[e.day] = by[e.day] || []).push(e));
  const today = S.day || 0,
    nx = L.filter((e) => !e.played).slice(0, 3),
    first = (new Date(Date.UTC(y, mo, 1)).getUTCDay() + 6) % 7,
    nd = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(),
    weeks = Math.ceil((first + nd) / 7),
    lg = (c) => `<img class="cl" src="${c == 'N' ? LGN : c == 'C' ? LGC : LGL}" alt="${calCmp(c)}" title="${calCmp(c)}">`;
  // Trêve : jours sans match entre deux journées de League espacées de plus de 7 jours.
  const tr = new Set();
  L.filter((e) => e.c == 'L').forEach((e, i, a) => {
    const n = a[i + 1];
    if (n && n.day - e.day > 8) for (let d = e.day + 1; d < n.day; d++) tr.add(d);
  });
  const strip = nx.length
    ? nx
        .map(
          (e) =>
            `<div class="cns"><span class="cnl">${e.opp.em}</span><div><b>${(e.c == 'N' ? ['1/4', '1/2', 'FIN'][e.k % 3] : calAb(e.opp.name))}</b><span class="mu">${fmtDay(e.day)}</span></div>${e.c == 'N' ? '' : e.c == 'C' ? '<i class="gs">Genesis</i>' : `<i class="${e.h ? 'dm' : 'ex'}">${e.h ? 'H' : 'A'}</i>`}${lg(e.c)}</div>`,
        )
        .join('')
    : '<div class="mu">No upcoming matches for now.</div>';
  const agd = agDays();
  let g = CALD.map((d) => `<div class="chd">${d}</div>`).join('');
  for (let i = 0; i < weeks * 7; i++) {
    const dn = i - first + 1,
      dt = new Date(Date.UTC(y, mo, dn)),
      n = calDay(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()),
      out = dn < 1 || dn > nd,
      es = by[n] || [];
    g += `<div class="cdc${out ? ' out' : ''}${n == today ? ' now' : ''}${es.length ? ' mt' : ''}${tr.has(n) && !es.length ? ' tr' : ''}"><span class="cdn">${dt.getUTCDate()}</span>${agd.has(n) && !out ? '<span class="cag" title="An event is scheduled that day" aria-label="Event scheduled"></span>' : ''}${es
      .map((e) => `<div class="cev" title="${calCmp(e.c)} · ${e.opp.name}${e.c == 'N' ? '' : e.c == 'C' ? ' · ' + GEN : e.h ? ' · at home' : ' · away'}"><span class="cnl">${e.opp.em}</span><span class="cab">${(e.c == 'N' ? ['1/4', '1/2', 'FIN'][e.k % 3] : calAb(e.opp.name))}</span>${e.c == 'N' ? '' : e.c == 'C' ? '<i class="gs">G</i>' : `<i class="${e.h ? 'dm' : 'ex'}">${e.h ? 'H' : 'A'}</i>`}${calRes(e)}${lg(e.c)}</div>`)
      .join('')}${tr.has(n) && !es.length && dn >= 1 && dn <= nd && n - 1 >= 0 && !tr.has(n - 1) ? '<span class="ctr">Break</span>' : ''}</div>`;
  }
  const ml = L.filter((e) => {
    const d = calDate(e.day);
    return d.getUTCFullYear() == y && d.getUTCMonth() == mo;
  });
  const list = ml.length
    ? ml
        .map(
          (e) =>
            `<div class="clr${e.day == nx[0]?.day && !e.played ? ' nxt' : ''}"><span class="cnl">${e.opp.em}</span><b>${e.opp.name}</b>${e.c == 'N' ? '' : e.c == 'C' ? `<i class="gs">${GEN}</i>` : `<i class="${e.h ? 'dm' : 'ex'}">${e.h ? 'Home' : 'Away'}</i>`}<span class="cpl">${lg(e.c)} ${calCmp(e.c)}</span><span class="mu">${fmtDay(e.day)}</span>${e.played ? calRes(e) : '<span class="mu">Upcoming</span>'}${e.rp ? `<button class="rpb" onclick="V.rp='${e.c}:${e.k}';render()">Report</button>` : ''}</div>`,
        )
        .join('')
    : '<div class="mu" style="padding:10px">No matches this month.</div>';
  return (
    `<div class="cal"><div class="card"><div class="tvh"><b>Upcoming matches</b>${hp('cal')}</div><div class="cnx">${strip}</div></div>` +
    `<div class="card"><div class="cmn"><button onclick="calGo(-1)" aria-label="Previous month">‹</button><b>${CALM[mo]} ${y}</b><button onclick="calGo(1)" aria-label="Next month">›</button><button onclick="calToday()" class="cto">Today</button></div><div class="cgr">${g}</div><div class="mu cagl"><span class="cag"></span> Event scheduled that day</div></div>` +
    `<div class="card"><div class="tvh"><b>Matches in ${CALM[mo]}</b></div>${list}</div>` +
    `<details class="dd card"><summary><b>All the season's fixtures</b></summary>${calAll()}</details>${rpView(L)}</div>`
  );
}
// RAPPORT DE MATCH : fenêtre avec score, statistiques, événements et notes.
function rpView(L) {
  if (!V.rp) return '';
  const [c, k] = V.rp.split(':'),
    e = L.find((x) => x.c == c && x.k == +k),
    r = e && e.rp;
  if (!r) return '';
  const bar = (l, a, b, pc) => {
      const t = a + b || 1;
      return `<div class="rpbr"><b>${a}${pc ? ' %' : ''}</b><div class="rpbt"><i style="width:${Math.round((100 * a) / t)}%"></i></div><span>${l}</span><div class="rpbt r"><i style="width:${Math.round((100 * b) / t)}%"></i></div><b>${b}${pc ? ' %' : ''}</b></div>`;
    },
    ic = (t) =>
      t == 'g' ? '<svg class="ic" aria-hidden="true"><use href="#i-ball"/></svg>' : t == 'r' ? '<i class="rpc r"></i>' : t == 'p' ? '<svg class="ic" aria-hidden="true"><use href="#i-target"/></svg>' : '<svg class="ic" aria-hidden="true"><use href="#i-fluid"/></svg>',
    ens = r.ev.map(([m, t, x]) => `<div class="rpe ${t}"><span class="mu">${m}’</span>${ic(t)}<span>${x}</span></div>`).join('') || '<div class="mu">No notable events.</div>',
    col = (s) =>
      `<div class="rpp"><b>${r.n[s]}</b>${(r.rt[s] || [])
        .map(([n, po, v, g, a]) => `<div class="rpr"><span class="mu">${po}</span><span class="rpn${n == r.mm ? ' mvp' : ''}">${n}${g ? ' · ' + g + ' goal' + (g > 1 ? 's' : '') : ''}${a ? ' · ' + a + ' assist' + (a > 1 ? 's' : '') : ''}</span><b class="${v >= 7 ? 'g' : v < 5.5 ? 'b' : ''}">${v.toFixed(1)}</b></div>`)
        .join('')}</div>`;
  return `<div class="mo" onclick="V.rp=null;render()"><div class="card rpm" onclick="event.stopPropagation()"><div class="rph"><span class="cnl">${r.em[0]}</span><b>${r.n[0]}</b><b class="rps">${r.sc[0]} - ${r.sc[1]}</b><b>${r.n[1]}</b><span class="cnl">${r.em[1]}</span></div><div class="mu" style="text-align:center">${calCmp(e.c)} · matchday ${e.k + 1} · ${fmtDay(r.day)}${r.mm ? ' · Player of the match: <b>' + r.mm + '</b>' : ''}</div><h2>Statistics</h2>${bar('Possession', r.st.po[0], r.st.po[1], 1)}${bar('Shots', r.st.tir[0], r.st.tir[1])}${bar('Shots on target', r.st.cad[0], r.st.cad[1])}${bar('Passes', r.st.pas[0], r.st.pas[1])}${bar('Fouls', r.st.fau[0], r.st.fau[1])}<h2>Events</h2><div class="rpev">${ens}</div><h2>Player ratings</h2><div class="rpg">${col(0)}${col(1)}</div><div class="ctl" style="margin-top:10px"><button class="p" onclick="V.rp=null;render()">Close</button></div></div></div>`;
}
// Ancien affichage : toutes les rencontres de chaque journée.
function calAll() {
  let h = '<div class="ctl"><button onclick="V.all=!V.all;render()">' + (V.all ? 'Less' : 'Whole season') + '</button></div>';
  for (
    let d = V.all ? 0 : Math.max(0, S.md - 1);
    d < (V.all ? S.fx.length : Math.min(S.fx.length, S.md + 4));
    d++
  )
    h +=
      `<div class="card"><b class="mu">Matchday ${d + 1} · ${fmtDay(dateOf(d))}${d == S.md ? ' · next' : ''}</b>` +
      S.fx[d]
        .map(([a, b]) => {
          const r = (S.hist[d] || []).find((z) => z[0] == a && z[1] == b),
            m = a == S.t || b == S.t;
          return `<div style="padding:2px 0;${m ? 'font-weight:700;color:var(--ac)' : ''}">${S.teams[a].name} <b>${r ? r[2] + '-' + r[3] : 'vs'}</b> ${S.teams[b].name}</div>`;
        })
        .join('') +
      '</div>';
  return h;
}
// Position d'un joueur sur le terrain (x, y entre 0 et 1) selon la formation et son rôle.
function pos(t, k, sd) {
  const s = slots(t.form),
    ty = POS.indexOf(s[k]),
    n = FORM[t.form][ty],
    j = s.slice(0, k).filter((z) => z == s[k]).length,
    x = [0.05, 0.24, 0.46, 0.68][ty],
    y = n == 1 ? 0.5 : 0.15 + (0.7 * j) / (n - 1),
    q = t.sq && t.lu ? t.sq[t.lu[k]] : null,
    dx = q && q.dp && ty > 0 ? Math.max(-2, Math.min(2, +q.dp || 0)) * 0.045 : 0;
  // Hauteur individuelle (p.dp, de −2 à +2) : décale le joueur vers son but ou vers le but adverse.
  const xx = Math.max(0.1, Math.min(0.74, x + dx)),
    // Décalage latéral individuel (p.dl : −1 gauche, +1 droite), très léger.
    yy = q && q.dl && ty > 0 ? Math.max(0.04, Math.min(0.96, y + Math.sign(q.dl) * 0.07)) : y;
  return sd ? [1 - xx, yy] : [xx, yy];
}
// Dessine un terrain simple en SVG.
function field(inner) {
  return `<svg viewBox="0 0 105 68" style="width:100%;background:#2e7d32;border-radius:8px"><g fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".4"><rect x="1" y="1" width="103" height="66"/><line x1="52.5" y1="1" x2="52.5" y2="67"/><circle cx="52.5" cy="34" r="8"/><rect x="1" y="18" width="16" height="32"/><rect x="88" y="18" width="16" height="32"/></g>${inner}</svg>`;
}
// Motifs de maillot disponibles (bandes, moitiés, chevron…).
const JP = [
  ['v', 'Vertical stripes'],
  ['u', 'Plain'],
  ['h', 'Horizontal stripes'],
  ['m', 'Two halves'],
  ['c', 'Chevron'],
  ['d', 'Diagonal band'],
];
// Photos de joueurs ajoutées à la main : 'Nom du joueur': adresse de l'image.
const PHOTOS = {}; /* Photos de visage : ajouter ici 'Nom du joueur':'adresse-ou-data-url' (voir README). */
// Vrai si un motif de maillot est débloqué.
function kOk(p) {
  return !KDEC.some((d) => d[0] == p) || unl('kd_' + p);
}
// Liste des motifs disponibles (de base + débloqués).
function jpList() {
  return JP.concat(KDEC.filter((d) => unl('kd_' + d[0])).map((d) => [d[0], d[1]]));
}
// Renvoie le maillot d'une équipe (motif, couleur principale a, couleur secondaire b).
function kitOf(t) {
  const pl = PAL[t.name] || ['#4b3fd9', '#ffb703'],
    k = t.kit || {};
  // Clubs adverses sans maillot personnalisé : un motif de base choisi une fois pour toutes d'après
  // leur nom (pour que tous ne portent pas des bandes verticales). Le club du joueur garde « v ».
  let dp = 'v';
  if (!k.p && typeof S != 'undefined' && S && S.teams && t !== S.teams[S.t]) {
    let h = 0;
    for (const ch of t.name || '') h = (h * 31 + ch.charCodeAt(0)) % 9973;
    dp = ['v', 'u', 'h', 'm', 'c', 'd'][h % 6];
  }
  return { p: k.p && kOk(k.p) ? k.p : dp, a: k.a || pl[0], b: k.b || pl[1], c: k.c || pl[1] };
}
// Numéro de maillot d'un joueur (unique dans l'équipe). Les numéros de la Ligue (num) et ceux de la Cup (nc) sont indépendants.
const numKey = () => (S && S.ctx == 'C' ? 'nc' : 'num');
function pnum(t, p) {
  const K = numKey();
  if (!p[K]) {
    const used = new Set(t.sq.map((x) => x[K]).filter(Boolean));
    // Numéros retirés au Hall of Fame : plus attribués dans le club.
    if (K == 'num' && t === me() && typeof hofNums == 'function') hofNums().forEach((n) => used.add(n));
    let h = 7;
    for (const c of p.n) h = (h * 31 + c.charCodeAt(0)) % 100003;
    let n = p.p == 'GK' && !used.has(1) ? 1 : 2 + (h % 98);
    while (used.has(n)) n = (n % 99) + 1;
    p[K] = n;
  }
  return p[K];
}
let JID = 0;
// Dessine un maillot en SVG avec motif, couleurs, numéro et nom.
function jersey(k, num, name, sz = 96) {
  const id = 'jk' + ++JID,
    L = (c) => {
      const q = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      return 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2];
    },
    body = 'M32 8L8 26 0 58l22 8 6-12v66h64V54l6 12 22-8-8-32L88 8Q60 26 32 8Z',
    pat =
      {
        u: '',
        v: [0, 1, 2, 3, 4, 5]
          .map((i) => (i % 2 ? `<rect x="${i * 20}" y="0" width="20" height="130" fill="${k.b}"/>` : ''))
          .join(''),
        h: [0, 1, 2, 3, 4, 5, 6]
          .map((i) => (i % 2 ? `<rect x="0" y="${i * 19}" width="120" height="19" fill="${k.b}"/>` : ''))
          .join(''),
        m: `<rect x="60" y="0" width="60" height="130" fill="${k.b}"/>`,
        c: `<path d="M0 60L60 100 120 60V84L60 124 0 84Z" fill="${k.b}"/>`,
        star: [
          [22, 26],
          [98, 26],
          [60, 58],
          [22, 92],
          [98, 92],
          [60, 120],
        ]
          .map(
            ([x, y]) =>
              `<polygon fill="${k.b}" points="${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
                .map((i) => {
                  const r = i % 2 ? 4.4 : 10,
                    a = -Math.PI / 2 + (i * Math.PI) / 5;
                  return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1);
                })
                .join(' ')}"/>`,
          )
          .join(''),
        bolt: `<polygon fill="${k.b}" points="72,0 36,74 58,74 46,134 90,52 66,52 84,0"/>`,
        grad: `<linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="${k.a}"/><stop offset="1" stop-color="${k.b}"/></linearGradient><rect width="120" height="134" fill="url(#g${id})"/>`,
        check: [0, 1, 2, 3, 4, 5, 6, 7, 8]
          .map((r) =>
            [0, 1, 2, 3, 4, 5, 6, 7]
              .map((c) =>
                (r + c) % 2 ? `<rect x="${c * 15}" y="${r * 15}" width="15" height="15" fill="${k.b}"/>` : '',
              )
              .join(''),
          )
          .join(''),
        wave: [34, 64, 94, 124]
          .map(
            (y) =>
              `<path d="M0 ${y}Q15 ${y - 10} 30 ${y}T60 ${y}T90 ${y}T120 ${y}" fill="none" stroke="${k.b}" stroke-width="11"/>`,
          )
          .join(''),
        dia: [0, 1, 2, 3]
          .map((r) =>
            [0, 1, 2, 3, 4]
              .map(
                (c) =>
                  `<polygon fill="${(r + c) % 2 ? k.b : 'none'}" points="${c * 30 - (r % 2 ? 15 : 0) + 15},${r * 34} ${c * 30 - (r % 2 ? 15 : 0) + 30},${r * 34 + 17} ${c * 30 - (r % 2 ? 15 : 0) + 15},${r * 34 + 34} ${c * 30 - (r % 2 ? 15 : 0)},${r * 34 + 17}"/>`,
              )
              .join(''),
          )
          .join(''),
        d: `<path d="M0 100L90 0H120V30L30 130H0Z" fill="${k.b}" transform="translate(0,0)"/>`,
      }[k.p] || '',
    tc = L(k.p == 'm' || k.p == 'h' || k.p == 'v' ? k.a : k.a) > 150 ? '#0a0c22' : '#ffffff',
    oc = tc == '#ffffff' ? '#0a0c22' : '#ffffff',
    nm = name ? String(name).split(' ').slice(-1)[0].toUpperCase() : '';
  return `<svg class="jsy" viewBox="0 0 120 134" width="${sz}" height="${Math.round((sz * 134) / 120)}" role="img" aria-label="Shirt${nm ? ' ' + nm : ''} ${num || ''}"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="120" height="134" fill="${k.a}"/>${pat}<path d="M0 54L22 66 28 54V130H0Z" fill="${k.c}" opacity=".0"/></g><path d="${body}" fill="none" stroke="#0a0c22" stroke-width="3" stroke-linejoin="round"/><path d="M44 8Q60 30 76 8" fill="${k.c}" stroke="#0a0c22" stroke-width="3"/><path d="M0 58l22 8M120 58l-22 8" stroke="${k.c}" stroke-width="9"/>${nm ? `<text x="60" y="48" text-anchor="middle" font-size="${nm.length > 9 ? 9 : 12}" font-family="Bagel Fat One,Exo 2,sans-serif" fill="${tc}" stroke="${oc}" stroke-width=".8" paint-order="stroke">${nm}</text>` : ''}${num != null && num !== '' ? `<text x="60" y="94" text-anchor="middle" font-size="44" font-family="Bagel Fat One,Exo 2,sans-serif" fill="${tc}" stroke="${oc}" stroke-width="2.4" paint-order="stroke">${num}</text>` : ''}</svg>`;
}
// Portraits des joueurs (images). Les images sont dans js/images.js (IMGS).
const LNF = [
    IMGS.i3,
    IMGS.i4,
    IMGS.i5,
    IMGS.i6,
    IMGS.i7,
    IMGS.i8,
    IMGS.i9,
    IMGS.i10,
    IMGS.i11,
    IMGS.i12,
    IMGS.i13,
    IMGS.i14,
    IMGS.i15,
    IMGS.i16,
    IMGS.i17,
    IMGS.i18,
    IMGS.i19,
    IMGS.i20,
    IMGS.i21,
    IMGS.i22,
  ],
  PDF = [
    IMGS.i23,
    IMGS.i24,
    IMGS.i25,
    IMGS.i26,
    IMGS.i27,
    IMGS.i28,
    IMGS.i29,
    IMGS.i30,
    IMGS.i31,
    IMGS.i32,
    IMGS.i33,
    IMGS.i34,
    IMGS.i35,
    IMGS.i36,
    IMGS.i37,
    IMGS.i38,
    IMGS.i39,
    IMGS.i40,
    IMGS.i41,
    IMGS.i42,
    IMGS.i43,
    IMGS.i44,
    IMGS.i45,
    IMGS.i46,
    IMGS.i47,
  ],
  SDF = [
    IMGS.i48,
    IMGS.i49,
    IMGS.i50,
    IMGS.i51,
    IMGS.i52,
    IMGS.i53,
    IMGS.i54,
    IMGS.i55,
    IMGS.i56,
    IMGS.i57,
    IMGS.i58,
    IMGS.i59,
    IMGS.i60,
    IMGS.i61,
    IMGS.i62,
    IMGS.i63,
    IMGS.i64,
    IMGS.i65,
    IMGS.i66,
    IMGS.i67,
    IMGS.i68,
    IMGS.i69,
    IMGS.i70,
    IMGS.i71,
    IMGS.i72,
    IMGS.i73,
    IMGS.i74,
    IMGS.i75,
    IMGS.i76,
    IMGS.i77,
  ],
  EDF = [
    IMGS.i78,
    IMGS.i79,
    IMGS.i80,
    IMGS.i81,
    IMGS.i82,
    IMGS.i83,
    IMGS.i84,
    IMGS.i85,
    IMGS.i86,
    IMGS.i87,
    IMGS.i88,
    IMGS.i89,
    IMGS.i90,
    IMGS.i91,
    IMGS.i92,
    IMGS.i93,
    IMGS.i94,
    IMGS.i95,
    IMGS.i96,
    IMGS.i97,
    IMGS.i98,
    IMGS.i99,
    IMGS.i100,
    IMGS.i101,
    IMGS.i102,
    IMGS.i103,
    IMGS.i104,
    IMGS.i105,
    IMGS.i106,
    IMGS.i107,
  ],
SKF = [
    IMGS.i144,
    IMGS.i145,
    IMGS.i146,
    IMGS.i147,
    IMGS.i148,
    IMGS.i149,
    IMGS.i150,
    IMGS.i151,
    IMGS.i152,
    IMGS.i153,
    IMGS.i154,
    IMGS.i155,
    IMGS.i156,
    IMGS.i157,
    IMGS.i158,
    IMGS.i159,
    IMGS.i160,
    IMGS.i161,
    IMGS.i162,
    IMGS.i163,
    IMGS.i164,
    IMGS.i165,
    IMGS.i166,
    IMGS.i167,
    IMGS.i168,
    IMGS.i169,
    IMGS.i170,
    IMGS.i171,
    IMGS.i172,
    IMGS.i173,
  ],
  WBF = [
    IMGS.i174,
    IMGS.i175,
    IMGS.i176,
    IMGS.i177,
    IMGS.i178,
    IMGS.i179,
    IMGS.i180,
    IMGS.i181,
    IMGS.i182,
    IMGS.i183,
    IMGS.i184,
    IMGS.i185,
    IMGS.i186,
    IMGS.i187,
    IMGS.i188,
    IMGS.i189,
    IMGS.i190,
    IMGS.i191,
    IMGS.i192,
    IMGS.i193,
    IMGS.i194,
    IMGS.i195,
    IMGS.i196,
    IMGS.i197,
    IMGS.i198,
    IMGS.i199,
    IMGS.i200,
    IMGS.i201,
    IMGS.i202,
    IMGS.i203,
  ],
  XNF = [
    IMGS.i234,
    IMGS.i235,
    IMGS.i236,
    IMGS.i237,
    IMGS.i238,
    IMGS.i239,
    IMGS.i240,
    IMGS.i241,
    IMGS.i242,
    IMGS.i243,
    IMGS.i244,
    IMGS.i245,
    IMGS.i246,
    IMGS.i247,
    IMGS.i248,
    IMGS.i249,
    IMGS.i250,
    IMGS.i251,
    IMGS.i252,
    IMGS.i253,
    IMGS.i254,
    IMGS.i255,
    IMGS.i256,
    IMGS.i257,
    IMGS.i258,
    IMGS.i259,
    IMGS.i260,
    IMGS.i261,
    IMGS.i262,
    IMGS.i263,
  ],
  TGF = [
    IMGS.i264,
    IMGS.i265,
    IMGS.i266,
    IMGS.i267,
    IMGS.i268,
    IMGS.i269,
    IMGS.i270,
    IMGS.i271,
    IMGS.i272,
    IMGS.i273,
    IMGS.i274,
    IMGS.i275,
    IMGS.i276,
    IMGS.i277,
    IMGS.i278,
    IMGS.i279,
    IMGS.i280,
    IMGS.i281,
    IMGS.i282,
    IMGS.i283,
    IMGS.i284,
    IMGS.i285,
    IMGS.i286,
    IMGS.i287,
    IMGS.i288,
    IMGS.i289,
    IMGS.i290,
    IMGS.i291,
    IMGS.i292,
    IMGS.i293,
  ],
  PRF = [
    IMGS.i294,
    IMGS.i295,
    IMGS.i296,
    IMGS.i297,
    IMGS.i298,
    IMGS.i299,
    IMGS.i300,
    IMGS.i301,
    IMGS.i302,
    IMGS.i303,
    IMGS.i304,
    IMGS.i305,
    IMGS.i306,
    IMGS.i307,
    IMGS.i308,
    IMGS.i309,
    IMGS.i310,
    IMGS.i311,
    IMGS.i312,
    IMGS.i313,
    IMGS.i314,
    IMGS.i315,
    IMGS.i316,
    IMGS.i317,
  ],
  TCF = [
    IMGS.i318,
    IMGS.i319,
    IMGS.i320,
    IMGS.i321,
    IMGS.i322,
    IMGS.i323,
    IMGS.i324,
    IMGS.i325,
    IMGS.i326,
    IMGS.i327,
    IMGS.i328,
    IMGS.i329,
    IMGS.i330,
    IMGS.i331,
    IMGS.i332,
    IMGS.i333,
    IMGS.i334,
    IMGS.i335,
    IMGS.i336,
    IMGS.i337,
    IMGS.i338,
    IMGS.i339,
    IMGS.i340,
    IMGS.i341,
    IMGS.i342,
    IMGS.i343,
    IMGS.i344,
    IMGS.i345,
    IMGS.i346,
    IMGS.i347,
  ],
  VGF = [
    IMGS.i348,
    IMGS.i349,
    IMGS.i350,
    IMGS.i351,
    IMGS.i352,
    IMGS.i353,
    IMGS.i354,
    IMGS.i355,
    IMGS.i356,
    IMGS.i357,
    IMGS.i358,
    IMGS.i359,
    IMGS.i360,
    IMGS.i361,
    IMGS.i362,
    IMGS.i363,
    IMGS.i364,
    IMGS.i365,
    IMGS.i366,
    IMGS.i367,
    IMGS.i368,
    IMGS.i369,
    IMGS.i370,
    IMGS.i371,
    IMGS.i372,
    IMGS.i373,
    IMGS.i374,
    IMGS.i375,
    IMGS.i376,
    IMGS.i377,
  ],
  KDF = [
    IMGS.i378,
    IMGS.i379,
    IMGS.i380,
    IMGS.i381,
    IMGS.i382,
    IMGS.i383,
    IMGS.i384,
    IMGS.i385,
    IMGS.i386,
    IMGS.i387,
    IMGS.i388,
    IMGS.i389,
    IMGS.i390,
    IMGS.i391,
    IMGS.i392,
    IMGS.i393,
    IMGS.i394,
    IMGS.i395,
    IMGS.i396,
    IMGS.i397,
    IMGS.i398,
    IMGS.i399,
    IMGS.i400,
    IMGS.i401,
    IMGS.i402,
    IMGS.i403,
    IMGS.i404,
    IMGS.i405,
    IMGS.i406,
    IMGS.i407,
  ],
  RYF = [
    IMGS.i204,
    IMGS.i205,
    IMGS.i206,
    IMGS.i207,
    IMGS.i208,
    IMGS.i209,
    IMGS.i210,
    IMGS.i211,
    IMGS.i212,
    IMGS.i213,
    IMGS.i214,
    IMGS.i215,
    IMGS.i216,
    IMGS.i217,
    IMGS.i218,
    IMGS.i219,
    IMGS.i220,
    IMGS.i221,
    IMGS.i222,
    IMGS.i223,
    IMGS.i224,
    IMGS.i225,
    IMGS.i226,
    IMGS.i227,
    IMGS.i228,
    IMGS.i229,
    IMGS.i230,
    IMGS.i231,
    IMGS.i232,
    IMGS.i233,
  ],
  CYF = [
    IMGS.i108,
    IMGS.i109,
    IMGS.i110,
    IMGS.i111,
    IMGS.i112,
    IMGS.i113,
    IMGS.i114,
    IMGS.i115,
    IMGS.i116,
    IMGS.i117,
    IMGS.i118,
    IMGS.i119,
    IMGS.i120,
    IMGS.i121,
    IMGS.i122,
    IMGS.i123,
    IMGS.i124,
    IMGS.i125,
    IMGS.i126,
    IMGS.i127,
    IMGS.i128,
    IMGS.i129,
    IMGS.i130,
    IMGS.i131,
    IMGS.i132,
    IMGS.i133,
    IMGS.i134,
    IMGS.i135,
    IMGS.i136,
    IMGS.i137,
    IMGS.i138,
    IMGS.i139,
    IMGS.i140,
    IMGS.i141,
    IMGS.i142,
    IMGS.i143,
  ];
// Table des portraits par planète : liste d'images, indices des visages masculins (m) et féminins
// (w).
const FACES = {
    Xzion: { i: LNF, m: [0, 1, 2, 4, 6, 8, 10, 12, 13, 15, 16, 18], w: [3, 5, 7, 9, 11, 14, 17, 19] },
    Cyclopia: { i: CYF, u: 1, m: [], w: [] },
    Hektonïa: {
      i: EDF,
      m: [0, 2, 3, 7, 9, 10, 11, 17, 18, 19, 22, 24, 28],
      w: [1, 4, 5, 6, 8, 12, 13, 14, 15, 16, 20, 21, 23, 25, 26, 27, 29],
    },
    Ombra: {
      i: SDF,
      m: [0, 2, 3, 4, 6, 11, 12, 13, 14, 15, 16, 20, 21, 22, 24, 25, 26, 27],
      w: [1, 5, 7, 8, 9, 10, 17, 18, 19, 23, 28, 29],
    },
    Paradisia: { i: PDF, u: 1, m: [], w: [] },
    // c = portraits des personnages de la série (nom du joueur → numéro du portrait, à partir de 0).
    // Ces portraits ne sont jamais donnés à un joueur inventé.
    Akillian: { c: { 'D’Jok': 3, 'Micro-Ice': 6, Sinedd: 27, Rocket: 2, Tia: 5, Mei: 4, Thran: 0, Ahito: 1 }, i: SKF, m: [0, 1, 2, 3, 6, 8, 10, 11, 12, 14, 15, 16, 17, 19, 20, 22, 24, 26, 27, 28, 29], w: [4, 5, 7, 9, 13, 18, 21, 23, 25] },
    'Wamba Prime': { i: WBF, m: [0, 1, 2, 3, 6, 7, 8, 12, 14, 16, 18, 19, 20, 23, 26, 28, 29], w: [4, 5, 9, 10, 11, 13, 15, 17, 21, 22, 24, 25, 27] },
    'Xenon Archipelago': { i: XNF, u: 1, m: [], w: [] },
    Tigre: { i: TGF, u: 1, m: [], w: [] },
    Pirates: { i: PRF, u: 1, m: [], w: [] },
    Technoïd: { i: TCF, u: 1, m: [], w: [] },
    Vega: { i: VGF, u: 1, m: [], w: [] },
    Kaldor: { i: KDF, u: 1, m: [], w: [] },
    Unadar: { i: RYF, m: [], w: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29] },
  },
  GOV = { Warren: 'M', Nitro: 'M', Sarlight: 'F' },
  GFW = new Set(
    'Nyra Iris Juno Mira Wren Sable Nova Kaya Opal Talia Xara Yara Lyra Vela Seren Ione Zara Elin Kira Sela Mara Tessa Livia Neva Aria Elara Syla Orla'.split(
      ' ',
    ),
  );
// Genre d'un joueur (M ou F) selon sa planète et son prénom.
function gOf(p) {
  const f = p.n.split(' ')[0],
    pl = planet(p.og || '');
  if (pl == 'Cyclopia') return 'M';
  if (pl == 'Hektonïa' || pl == 'Unadar') return 'F';
  if (pl == 'Technoïd') return 'N';
  if (GOV[f]) return GOV[f];
  if (p.g_) return p.g_;
  return GFW.has(f) ? 'F' : 'M';
}
// Planètes dont les portraits sont ACTIFS. Pour activer d'autres équipes : ajouter leur nom ici
// (ex. ['Xzion','Cyclopia']).
// PROTOTYPES : planètes dont les portraits sont encore des essais (visibles seulement pour le
// créateur). Liste vidée au patch 1.36 : portraits provisoires masqués.
const FACE_PROTO = Object.keys(FACES).filter((k) => k != 'Xzion'), // portraits de toutes les planètes réactivés (1.39.0.3)
  FACE_ON = ['Xzion', ...FACE_PROTO];
// Choisit le portrait d'un joueur (sans doublon dans l'univers, selon son genre).
function lnFace(p) {
  try {
    // Les Tigres Rouges partagent la planète des Snow Kids mais ont leur propre planche de portraits.
    const pl = p.og == 'Tigres Rouges' ? 'Tigre' : planet(p.og || ''),
      F = FACE_ON.includes(pl) ? FACES[pl] : null;
    if (!F) return '';
    // Personnages canon : toujours leur propre portrait ; les autres joueurs n'en reçoivent jamais un réservé.
    const rs = F.c ? Object.values(F.c) : [];
    if (F.c && p.c && F.c[p.n] != null) {
      p.fk = F.c[p.n];
      p.fp = pl;
    } else if (rs.length && !p.c && p.fp == pl && rs.includes(p.fk)) p.fk = null;
    if (p.fk == null || p.fp != pl) {
      const u = new Set();
      [S.teams, S.alt && S.alt.teams].forEach((a) =>
        (a || []).forEach((t) =>
          t.sq.forEach((x) => {
            if (x.fk != null && x.fp == pl) u.add(x.fk);
          }),
        ),
      );
      const L = F.u ? F.i.map((_, k) => k) : gOf(p) == 'F' ? F.w : F.m;
      let i = L.find((k) => !u.has(k) && !rs.includes(k));
      if (i == null) {
        let h = 0;
        for (const c of p.n) h = (h * 31 + c.charCodeAt(0)) % L.length;
        const L2 = L.filter((k) => !rs.includes(k));
        i = (L2.length ? L2 : L)[h % (L2.length || L.length)];
      }
      p.fk = i;
      p.fp = pl;
    }
    return F.i[p.fk] || '';
  } catch (e) {
    return '';
  }
}
// Adresse de l'image à utiliser pour un joueur.
function phUrl(p) {
  try {
    return PHOTOS[p.n] || p.ph || lnFace(p);
  } catch (e) {
    return '';
  }
}
// Style CSS qui met le portrait en fond d'une carte.
function phBg(p) {
  const u = phUrl(p);
  return u
    ? `;--pa:linear-gradient(180deg,rgba(8,12,24,.25),rgba(8,12,24,.78));--pb:url('${u}') center top/cover no-repeat;background:var(--pa),var(--pb)`
    : '';
}
// Balise image du portrait d'un joueur (ou cadre vide).
function photo(p) {
  const u = phUrl(p);
  return u
    ? `<img class="pfph" src="${u}" alt="${p.n}">`
    : `<div class="pfph" title="Photo coming soon"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="24" r="12" fill="currentColor"/><path d="M8 62c2-18 12-26 24-26s22 8 24 26z" fill="currentColor"/></svg></div>`;
}
// Change une couleur ou un motif du maillot du club.
function setKit(k, v) {
  const t = me();
  t.kit = { ...kitOf(t), [k]: v };
  save();
  render();
}
// Remet le maillot aux couleurs d'origine.
function resetKit() {
  delete me().kit;
  save();
  render();
}
// Carte « Maillot » avec aperçu et réglages.
function kitCard() {
  const t = me(),
    k = kitOf(t),
    st = t.lu
      .slice(0, 4)
      .map((i) => t.sq[i])
      .filter(Boolean);
  return `<div class="card"><b>Kit of ${t.name}</b> ${hp('kit')}<div class="kitr"><div class="kitp">${st.map((p) => `<div class="kitj">${jersey(k, pnum(t, p), p.n, 92)}</div>`).join('')}</div><div class="kitc"><label>Pattern <select onchange="setKit('p',this.value)">${jpList()
    .map(([v, n]) => `<option value="${v}" ${k.p == v ? 'selected' : ''}>${n}</option>`)
    .join(
      '',
    )}</select></label><label>Primary colour <input type="color" value="${k.a}" onchange="setKit('a',this.value)"></label><label>Secondary colour <input type="color" value="${k.b}" onchange="setKit('b',this.value)"></label><label>Collar and cuffs <input type="color" value="${k.c}" onchange="setKit('c',this.value)"></label><button onclick="resetKit()">Club colours</button></div></div><div class="mu">Preview on your starters. Kits appear on player profiles; on the pitch, players wear your colours.</div></div>`;
}
/*MAN-START*/
// MOTEUR D'ANIMATION DES MATCHS (terrain 2D et 3D, passes, tirs, foule, rejeu). Tout est enfermé
// dans cette grande fonction : on n'y touche que pour changer l'apparence du match.
const MAN = (() => {
  // Outils mathématiques : clamp (limiter une valeur entre deux bornes), lerp (mélange entre deux
  // valeurs), eio (accélération/décélération douce).
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t,
    eio = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  // FNT = police du jeu ; W et H = taille du terrain en pixels (1000 × 600) dont tout le dessin
  // dépend.
  const FNT = '"Bagel Fat One","Exo 2",sans-serif',
    W = 1000,
    H = 600;
  // Transforme un texte en nombre stable (sert à choisir toujours les mêmes détails pour un même
  // joueur).
  const hash = (s) => {
    let h = 7;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 100003;
    return h;
  };
  // Générateur de hasard reproductible (même graine = même résultat).
  const mul = (a) => () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Convertit une couleur '#rrggbb' en trois nombres (rouge, vert, bleu).
  const rgb = (c) => {
    c = String(c || '#888888');
    if (c[0] != '#' || c.length < 7) return [136, 136, 136];
    const n = parseInt(c.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  // Distance entre deux couleurs : plus elle est petite, plus les couleurs se ressemblent.
  const dist = (a, b) => {
    const p = rgb(a),
      q = rgb(b);
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  };
  // Luminosité d'une couleur (0 = noir, 255 = blanc).
  const lum = (c) => {
    const p = rgb(c);
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
  };
  // Éclaircit (k > 1) ou assombrit (k < 1) une couleur.
  const shade = (c, k) =>
    '#' +
    rgb(c)
      .map((v) =>
        clamp((v * k) | 0, 0, 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  // Couleur avec transparence, au format CSS.
  const rgba = (c, a) => {
    const p = rgb(c);
    return `rgba(${p[0]},${p[1]},${p[2]},${a})`;
  };
  /* Thèmes de terrain par planète */
  // Thème de terrain par défaut : couleurs du ciel, de l'herbe, des lignes et effets d'ambiance.
  const TD = {
    sky: '#0d2b14',
    g: ['#2e8a3a', '#277d33'],
    l: '#ffffff',
    fx: '',
    af: 520,
    n: 'Standard pitch',
  };
  // THÈMES DE TERRAIN PAR PLANÈTE (couleurs, effets comme la neige ou la pluie). Modifier ici pour
  // changer le décor d'une planète.
  const TH = {
    Akillian: { sky: '#9cc4e4', g: ['#d4e6f6', '#c2daef'], l: '#4f7fb5', fx: 'snow', af: 700, dk: 0 },
    Ombra: { sky: '#0f0820', g: ['#2b2050', '#241a44'], l: '#a58cff', fx: 'star', af: 380 },
    Paradisia: { sky: '#aeeeff', g: ['#45dcc0', '#38c9ae'], l: '#ffffff', fx: 'spore', af: 620, dk: 0 },
    Xzion: { sky: '#14140a', g: ['#3c4118', '#343815'], l: '#ffe14a', fx: 'bolt', af: 560 },
    'Wamba Prime': { sky: '#0b3318', g: ['#2f9a40', '#278a36'], l: '#ffffff', fx: 'leaf', af: 480 },
    Unadar: { sky: '#321a0e', g: ['#8c5b34', '#7d4f2b'], l: '#f5dcb4', fx: 'ash', af: 420 },
    'Xenon Archipelago': { sky: '#06282a', g: ['#1f8f72', '#1a7f64'], l: '#c8fff2', fx: 'spore', af: 500 },
    Pirates: { sky: '#08162d', g: ['#3f6e90', '#356380'], l: '#ffffff', fx: 'wave', af: 450 },
    Hektonïa: { sky: '#2a1304', g: ['#d98a1c', '#c97d14'], l: '#fff6c4', fx: 'bolt', af: 600 },
    Cyclopia: { sky: '#1a0a2c', g: ['#7b3ba9', '#6d3299'], l: '#f3dcff', fx: 'star', af: 430 },
    Technoïd: { sky: '#0e131a', g: ['#5e6b77', '#535f6b'], l: '#d2e8ff', fx: 'grid', af: 520 },
    Vega: { sky: '#040920', g: ['#2559ba', '#1f4fa9'], l: '#d9e7ff', fx: 'star', af: 540 },
    Kaldor: { sky: '#150a2e', g: ['#5b38c2', '#4f2fb1'], l: '#eee2ff', fx: 'swirl', af: 400 },
    Ysolde: { sky: '#2a0a22', g: ['#c3498f', '#b24180'], l: '#ffe2f5', fx: 'star', af: 560 },
  };
  TH['Akillian'].n = 'Frozen plain of Akillian';
  TH['Ombra'].n = 'Arena of Ombra';
  TH['Paradisia'].n = 'Park of Paradisia';
  TH['Xzion'].n = 'Stormy stadium of Xzion';
  TH['Wamba Prime'].n = 'Jungle of Wamba Prime';
  TH['Unadar'].n = 'Quarry of Unadar';
  TH['Xenon Archipelago'].n = 'Marsh of the Xenon Archipelago';
  TH['Pirates'].n = 'Pirates\' deck';
  TH['Hektonïa'].n = 'Power plant of Hektonïa';
  TH['Cyclopia'].n = 'Cirque of Cyclopia';
  TH['Technoïd'].n = 'Complex of Technoïd';
  TH['Vega'].n = 'Observatory of Vega';
  TH['Kaldor'].n = 'Spiral of Kaldor';
  TH['Ysolde'].n = 'Garden of Ysolde';
  const FULL = true;
  // GEO = marges du terrain ; st = L'ÉTAT COMPLET de l'animation (positions des joueurs, ballon,
  // scène en cours, caméra…).
  const GEO = { mx: W * 0.045, my: H * 0.115 },
    st = {
      M: null,
      Q: [],
      cur: null,
      si: 0,
      t: 0,
      pos: [[], []],
      ang: [[], []],
      ball: { x: 0.5, y: 0.5, z: 0 },
      own: 0,
      hold: null,
      half: 0,
      ko: 1,
      v3: 0,
      vk: 0,
      cam: null,
      look: null,
      fx: [],
      cheer: 0,
      flash: 0,
      last: null,
      rpq: 0,
      rpl: 0,
      live: null,
      cutEnd: null,
      hold2: 0,
      fin: 0,
      raf: 0,
      pts: [],
      tm: 0,
      trail: [],
      ban: null,
      nums: null,
      th: TD,
      kit: null,
      w: null,
      cv: null,
      c: null,
      bg: null,
      bgk: '',
      aura: null,
      dive: 0,
      lastT: 0,
      acc: 0,
      id: 0,
      wasConn: false,
      sd: 0,
    };
  // Raccourci : trouve un élément de la page par son identifiant.
  const el = (id) => document.getElementById(id);
  // Vrai si l'animation de match est activée dans les paramètres.
  const on = () => !!(typeof ST !== 'undefined' && ST.an !== 0 && V.m);
  // Vrai en mode « léger » (moins d'effets) pour les petits ordinateurs.
  // Petites étiquettes de texte du terrain (numéros, noms) : dessinées une seule fois puis recopiées en image,
// ce qui est bien plus léger que de redessiner le texte à chaque image de l'animation.
const TXS = new Map();
function txSpr(txt, sz, col, stk) {
  const q = lite() ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    k = txt + '|' + sz + '|' + col + '|' + (stk || '') + '|' + q;
  let e = TXS.get(k);
  if (e) return e;
  const x0 = document.createElement('canvas').getContext('2d');
  x0.font = `${sz}px ${FNT}`;
  const pad = Math.ceil(sz * 0.25) + 2,
    w = Math.ceil(x0.measureText(txt).width) + pad * 2,
    h = Math.ceil(sz * 1.3) + pad * 2,
    c = document.createElement('canvas');
  c.width = Math.ceil(w * q);
  c.height = Math.ceil(h * q);
  const x = c.getContext('2d');
  x.scale(q, q);
  x.font = `${sz}px ${FNT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (stk) {
    x.lineWidth = sz * 0.16;
    x.strokeStyle = stk;
    x.strokeText(txt, w / 2, h / 2);
  }
  x.fillStyle = col;
  x.fillText(txt, w / 2, h / 2);
  e = { c, w, h };
  if (TXS.size > 500) TXS.clear();
  TXS.set(k, e);
  return e;
}
const lite = () => !!(ST.anlite || ST.rm);
  // Facteur de vitesse de l'animation selon le rythme choisi.
  const pf = () => [1.35, 1, 0.55][V.sp ?? 1];
  // Sens d'attaque d'une équipe (change à la mi-temps).
  const dirOf = (t) => ((t == 0) == (st.half == 0) ? 1 : -1);
  // Côté du but défendu par une équipe.
  const goalOf = (t) => (dirOf(t) > 0 ? 1 : 0);
  // Renvoie l'équipe t (0 ou 1) du match en cours.
  const tm = (t) => st.M.t[t];
  
  // Nom du joueur k de l'équipe t.
  const pname = (t, k) => {
    const T = tm(t),
      p = T.sq[T.lu[k]];
    return p ? p.n : 'Player';
  };
  const planetOf = (M) => planet(M.t[0].name);
  /* ---------- initialisation d’un match ---------- */
  // CHOIX DES COULEURS EN MATCH : chaque équipe garde la couleur principale de son maillot. Si les
  // deux sont trop proches, la seconde est éclaircie ou assombrie. Le gardien reçoit une couleur
  // différente.
  function kits(M) {
    const q0 = kitOf(M.t[0]),
      q1 = kitOf(M.t[1]),
      a = [q0.a, q0.b],
      b = [q1.a, q1.b];
    let ka = a[0],
      kb = b[0];
    if (dist(ka, kb) < 110)
      kb =
        lum(kb) < 85 && lum(ka) < 85 ? shade(kb, 4.2) : lum(kb) >= lum(ka) ? shade(kb, 0.58) : shade(kb, 1.7);
    if (dist(ka, kb) < 60) kb = lum(ka) > 140 ? '#222a44' : '#f4f6ff';
    // Gardiens : maillot de leur équipe avec les couleurs inversées (secondaire en principale, principale en secondaire).
    const kc = [ka, kb],
      g1 = [a[1], b[1]].map((x, t) => (dist(x, kc[t]) < 70 ? (lum(kc[t]) > 140 ? shade(kc[t], 0.5) : shade(kc[t], 1.9)) : x)),
      gk = g1,
      gk2 = kc;
    // Motif et couleur du col / des poignets (repris par les joueurs en 3D et en 2D).
    return { c: [ka, kb], c2: [a[1], b[1]], gk, gk2, p: [q0.p, q1.p], c3: [q0.c, q1.c] };
  }
  // MAILLOT EN 3D : formes du motif sur le devant et le dos du torse, en coordonnées 0..1
  // (u : de gauche à droite, v : de haut en bas). Les motifs détaillés de l'éditeur (étoiles, éclair,
  // vagues, losanges) sont simplifiés pour le moteur 3D à faces planes.
  const KP3 = (() => {
    const R = (u0, u1, v0, v1) => [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      star = (cu, cv, ru, rv) =>
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const r = i % 2 ? 0.42 : 1,
            a = -Math.PI / 2 + (i * Math.PI) / 5;
          return [cu + ru * r * Math.cos(a), cv + rv * r * Math.sin(a)];
        }),
      dia = (cu, cv, ru, rv) => [
        [cu, cv - rv],
        [cu + ru, cv],
        [cu, cv + rv],
        [cu - ru, cv],
      ],
      chk = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2) chk.push(R(c / 4, (c + 1) / 4, r / 3, (r + 1) / 3));
    return {
      u: [],
      v: [R(0.2, 0.4, 0, 1), R(0.6, 0.8, 0, 1)],
      h: [R(0, 1, 0.25, 0.5), R(0, 1, 0.75, 1)],
      m: [R(0.5, 1, 0, 1)],
      c: [
        [
          [0, 0.3],
          [0.5, 0.62],
          [1, 0.3],
          [1, 0.56],
          [0.5, 0.88],
          [0, 0.56],
        ],
      ],
      d: [
        [
          [0, 0],
          [0.32, 0],
          [1, 0.68],
          [1, 1],
          [0.68, 1],
          [0, 0.32],
        ],
      ],
      grad: [R(0, 1, 0.34, 0.56), R(0, 1, 0.56, 0.78), R(0, 1, 0.78, 1)],
      check: chk,
      star: [star(0.5, 0.42, 0.3, 0.24)],
      bolt: [
        [
          [0.62, 0],
          [0.28, 0.56],
          [0.5, 0.56],
          [0.38, 1],
          [0.78, 0.4],
          [0.56, 0.4],
          [0.74, 0],
        ],
      ],
      wave: [R(0, 1, 0.28, 0.4), R(0, 1, 0.58, 0.7), R(0, 1, 0.88, 1)],
      dia: [dia(0.2, 0.5, 0.17, 0.26), dia(0.5, 0.5, 0.17, 0.26), dia(0.8, 0.5, 0.17, 0.26)],
    };
  })();
  // Mélange deux couleurs #rrggbb (k = 0 : a, k = 1 : b).
  const kMix = (a, b, k) => {
    const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)),
      B = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('');
  };
  // Torse d'un joueur en 3D : bloc de la couleur principale, motif posé sur le devant et le dos,
  // col, bras aux couleurs du maillot avec poignets, et brassard rouge du capitaine sur le bras gauche.
  function torso3D(objs, x, y, z, w, h, d, ang, col, col2, col3, pat, cap, sw, cam) {
    R3.box(objs, x, y, z, w, h, d, col, ang);
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      W3 = (ox, oy, oz) => [x + ox * ca + oz * sa, y + oy, z - ox * sa + oz * ca],
      hx = w / 2,
      hy = h / 2,
      hz = d / 2 + 0.012,
      L = KP3[pat] || [];
    if (col2 && L.length)
      for (const side of [1, -1])
        L.forEach((poly, i) => {
          let v = poly.map(([u, vv]) => W3((side > 0 ? u - 0.5 : 0.5 - u) * w, (0.5 - vv) * h, side * hz));
          const n = V3.cross(V3.sub(v[1], v[0]), V3.sub(v[2], v[0])),
            out = V3.sub(W3(0, 0, side * hz), [x, y, z]);
          if (V3.dot(n, out) < 0) v = v.reverse();
          objs.push({ v, c: pat == 'grad' ? kMix(col, col2, (i + 1) / 3) : col2, zb: 0.5 });
        });
    // Col.
    R3.box(objs, x, y + hy + 0.035, z, w * 0.6, 0.07, d * 0.8, col3 || col2 || col, ang);
    // Bras (ils balancent à l'inverse des jambes) et poignets.
    const ah = h * 0.82;
    for (const s of [-1, 1]) {
      const ox = s * (hx + 0.12),
        oz = -s * sw * 0.9,
        p = W3(ox, -h * 0.05, oz);
      // Ordre d'affichage : le bras du côté de la caméra passe devant le torse (et son motif),
      // l'autre derrière.
      const C = R3.cam || cam,
        near = C ? Math.hypot(...V3.sub(p, C)) < Math.hypot(...V3.sub([x, y, z], C)) : true,
        zb = near ? 0.65 : -0.35,
        tmp = [];
      R3.box(tmp, p[0], p[1], p[2], 0.22, ah, 0.26, col, ang);
      const q = W3(ox, -h * 0.05 - ah / 2 + 0.06, oz);
      R3.box(tmp, q[0], q[1], q[2], 0.24, 0.11, 0.28, col3 || col2 || col, ang);
      tmp.forEach((f) => (f.zb = zb));
      // Brassard du capitaine : bande rouge en haut du bras gauche.
      if (cap && s < 0) {
        const b = W3(ox, -h * 0.05 + ah * 0.22, oz),
          t2 = [];
        R3.box(t2, b[0], b[1], b[2], 0.27, 0.15, 0.31, '#e3262f', ang);
        t2.forEach((f) => ((f.zb = zb + 0.12), tmp.push(f)));
      }
      tmp.forEach((f) => objs.push(f));
    }
  }
  // Numéros de maillot des joueurs en match.
  function nums(M) {
    return M.t.map((T) => {
      const o = {};
      T.lu.forEach((li, k) => {
        const p = T.sq[li];
        if (!p) return;
        if (p.p == 'GK' && !Object.values(o).includes(1)) {
          o[li] = 1;
          return;
        }
        o[li] = pnum(T, p);
      });
      return o;
    });
  }
  // Numéro d'un joueur.
  const numOf = (t, k) => {
    const T = tm(t);
    // Numéro réel du joueur actuellement sur le terrain (suit les remplacements et le choix du manager).
    const p = T.sq[T.lu[k]];
    return p ? pnum(T, p) : k + 1;
  };
  // Positions de départ au coup d'envoi.
  function koPos(t, k) {
    const T = tm(t),
      q = pos(T, k, 0),
      u = k ? q[0] * 0.78 : 0.04,
      d = dirOf(t);
    return [d > 0 ? u : 1 - u, 0.5 + (q[1] - 0.5) * 0.9];
  }
  // Prépare l'animation pour un nouveau match (équipes, couleurs, positions).
  function init(M) {
    st.M = M;
    st.Q = [];
    st.cur = null;
    st.si = 0;
    st.half = 0;
    st.ko = 1;
    st.own = 0;
    st.hold = null;
    st.v3 = 0;
    st.vk = 0;
    st.stall = 0;
    st.cam = null;
    st.look = null;
    st.camv = null;
    st.fx = [];
    st.cheer = 0;
    st.flash = 0;
    st.last = null;
    st.rpq = 0;
    st.rpl = 0;
    st.live = null;
    st.aura = null;
    st.dive = 0;
    st.ban = null;
    st.trail = [];
    st.gone = new Set();
    st.fin = 0;
    st.hold = null;
    st.sawSc = 0;
    st.id = 0;
    st.hold2 = 0;
    st.th = TH[planetOf(M)] || TD;
    st.kit = kits(M);
    st.nums = nums(M);
    st.bgk = '';
    for (let t = 0; t < 2; t++)
      for (let k = 0; k < 7; k++) {
        const q = koPos(t, k);
        st.pos[t][k] = q.slice();
        st.ang[t][k] = dirOf(t) > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    st.ball = { x: 0.5, y: 0.5, z: 0 };
    st.pts = [];
    M.vsc = null;
    M.vn = null;
    M.vmin = null;
    M.vst = null;
    if (!st.w) build();
    hud();
  }
  // Crée l'élément de page qui contient le canevas de l'animation.
  function build() {
    const w = document.createElement('div');
    w.className = 'anw';
    w.innerHTML =
      '<div class="anc"><canvas id="ancv"></canvas><div class="anpl" id="anpl"></div></div><div class="anb" id="anb"></div>';
    st.w = w;
    st.cv = w.querySelector('canvas');
    st.pl = w.querySelector('#anpl');
  }
  // Ajuste la taille du canevas à l'écran.
  function size() {
    const q = lite() ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const cv = st.cv;
    if (!cv) return;
    const w = Math.round(W * q),
      h = Math.round(H * q);
    if (cv.width != w || cv.height != h) {
      cv.width = w;
      cv.height = h;
      st.bgk = '';
    }
    st.c = cv.getContext('2d');
    st.c.setTransform(q, 0, 0, q, 0, 0);
  }
  /* ---------- interface autour du canvas ---------- */
  // Dessine les boutons sous le terrain (rejouer, vue 3D, foule, rythme).
  function hud() {
    const b = st.w && st.w.querySelector('#anb');
    if (!b) return;
    const tg = (k, l) =>
      `<button class="ant ${ST[k] ? 'on' : ''}" onclick="MAN.tog('${k}')" title="${l}">${l} ${ST[k] ? '✓' : '✕'}</button>`;
    b.innerHTML = `<button class="ant" onclick="MAN.replay()" ${st.last ? '' : 'disabled'} title="Replay the last key action in slow motion">Replay the action</button>${FULL ? tg('an3d', '3D view') : ''}${tg('anamb', 'Crowd')}<label class="ant">Pace <select onchange="MAN.pace(this.value)"><option value="0" ${ST.anp ? '' : 'selected'}>Full match</option><option value="1" ${ST.anp == 1 ? 'selected' : ''}>Highlights</option></select></label><span class="anth">${st.th.n || ''}</span>`;
  }
  // Active ou désactive une option d'animation (vue 3D, foule…).
  function tog(k) {
    ST[k] = ST[k] ? 0 : 1;
    stSave();
    if (k == 'anamb') amb.set();
    hud();
  }
  // Change le rythme du match (« Match complet », « Temps forts »…).
  function pace(v) {
    ST.anp = +v;
    stSave();
    hud();
  }
  // Place l'animation dans la page Match.
  function attach() {
    const h = el('anh');
    if (!h || !on()) return;
    if (!st.w) build();
    if (st.M !== V.m) init(V.m);
    if (st.w.parentNode !== h) h.appendChild(st.w);
    size();
    hud();
    amb.set();
    ui();
    if (!st.raf) {
      st.lastT = performance.now();
      st.raf = requestAnimationFrame(frame);
    }
  }
  // Vrai si le canevas de l'animation est bien affiché dans la page.
  const conn = () => !!(st.w && st.w.isConnected);
  // Vrai si une animation est en cours (scène, célébration ou rejeu).
  const busy = () => on() && st.M === V.m && !!(st.cur || st.Q.length || st.cutEnd || st.rpl || st.hold > 0);
  // Fait avancer le match plus vite quand aucune animation n'est en cours.
  const idle = () => {
    if (!on()) return true;
    if (st.M !== V.m) {
      if (V.m) init(V.m);
      return true;
    }
    if (!conn()) {
      flush();
      return true;
    }
    return !(st.cur || st.Q.length || st.cutEnd || st.rpl || st.rpq || st.hold > 0);
  };
  /* ---------- affichage différé (score, chrono, journal, stats) ---------- */
  // Texte de la minute affichée (ou « Terminé »).
  const clk = (M) => (M.done && !busy() ? 'Finished' : (M.vmin ?? M.min) + '’');
  // Score affiché pour un match.
  const sc = (M) => M.vsc || M.sc;
  // Journal du match affiché (du plus récent au plus ancien).
  // Pendant le match, le journal garde au plus LOGN lignes (les plus anciennes disparaissent une à une) pour ne
  // pas s'agrandir ; une fois le match terminé, il montre tout.
  const lg = (M) => {
    const a = (M.vn == null ? M.lg : M.lg.slice(0, M.vn)).slice().reverse();
    return M.done && !busy() ? a : a.slice(0, LOGN);
  };
  // Statistiques affichées pour un match.
  const sts = (M) => M.vst || M.st;
  // Met à jour le score, la minute et le journal affichés.
  function ui() {
    const M = st.M;
    if (!M) return;
    const a = el('ansc'),
      c = el('anclk'),
      l = el('anlg'),
      s = el('anst');
    if (a) a.textContent = sc(M).join(' - ');
    if (c) c.textContent = clk(M);
    const cm = el('ancm');
    if (cm) cm.innerHTML = lgR(lg(M)[0] || '');
    if (l) {
      l.classList.toggle('cap', !(M.done && !busy()));
      l.innerHTML = lgR(
        lg(M)
          .map((x) => `<div>${x}</div>`)
          .join('') || "<div class='mu'>The match hasn't started.</div>",
      );
    }
    if (s) s.innerHTML = lgR(statsBox(M));
  }
  // Termine proprement les scènes en attente.
  function drain() {
    const M = st.M;
    if (!M) return;
    M.vsc = null;
    M.vn = null;
    M.vmin = null;
    M.vst = null;
    ui();
    if (M.done) render();
  }
  /* ---------- file de scènes ---------- */
  // Ajoute une scène (but, tir, faute…) venant du moteur de match dans la file d'animation.
  function push(M, sx, n1, sc0, pre) {
    if (st.M !== M) init(M);
    // Si rien n'est « figé » à l'affichage (début de match, après un saut d'animation…), on fige l'état
    // d'avant la tranche pour que le journal ne devance pas l'animation.
    if (pre) {
      if (M.vn == null) M.vn = pre.n;
      if (M.vsc == null) M.vsc = sc0.slice();
      if (M.vst == null) M.vst = pre.st;
      if (M.vmin == null) M.vmin = pre.min;
    }
    const s = sx || { k: 'build', at: 0 };
    st.Q.push({
      ...s,
      id: ++st.id,
      min: M.min,
      sc: M.sc.slice(),
      sc0: sc0.slice(),
      n1,
      st: JSON.parse(JSON.stringify(M.st)),
      last: M.lastK != null ? M.lastK : M.et ? 0 : M.min >= 90 ? 2 : M.min == 45 && ST.ht ? 1 : 0,
      h2: M.min > 45,
    });
    if (!conn() || !on()) flush();
  }
  // Joue instantanément toutes les scènes restantes.
  function flush() {
    const M = st.M;
    endCut(true);
    if (M && st.Q.length) {
      const s = st.Q[st.Q.length - 1];
      M.vsc = s.sc;
      M.vn = s.n1;
      M.vmin = s.min;
      M.vst = s.st;
      st.Q = [];
      st.cur = null;
      st.rpl = 0;
      st.rpq = 0;
      if (s.last == 1 || (s.min == 45 && M.min > 45)) st.half = 1;
      if (M.min > 45) st.half = 1;
      if (M) ui();
    }
    st.cur = null;
    st.Q = [];
    st.rpl = 0;
    st.rpq = 0;
    if (M && M.vsc === undefined) {
    }
    if (M) {
      M.vsc = null;
      M.vn = null;
      M.vmin = null;
      M.vst = null;
    }
    amb.level(0.02);
  }
  /* ---------- génération du plan d’animation d’une scène ---------- */
  // CHORÉGRAPHIE D'UNE SCÈNE : décide qui passe à qui, d'où part le tir, comment se déplace le
  // ballon.
  function planOf(sc) {
    const rnd = mul(sc.id * 7919 + hash(sc.min + '' + sc.sc.join())),
      A = sc.at,
      D = 1 - A,
      sl = slots(tm(A).form),
      f = pf();
    const tier = (k) => ({ GK: 0, DEF: 1, MID: 2, ATT: 3 })[sl[k]] ?? 1,
      fast = ST.anp == 1 && sc.k != 'shot';
    const segs = [],
      shot = sc.k == 'shot',
      onT = shot && sc.o != 'miss';
    const pickW = (ex, w, tt = A) => {
      const c = [];
      for (let k = 0; k < 7; k++)
        if (!ex.includes(k) && !st.gone.has(tt + '_' + k)) {
          const x = w(k);
          if (x > 0) c.push([k, x]);
        }
      if (!c.length) return (ex[0] + 1) % 7;
      let r = rnd() * c.reduce((a, b) => a + b[1], 0);
      for (const [k, x] of c) {
        r -= x;
        if (r <= 0) return k;
      }
      return c[0][0];
    };
    const sp0 = !!(sc.pen || sc.fk),
      n = sp0 ? 0 : fast ? 1 : shot ? (ST.anp == 1 ? 2 : 3 + ((rnd() * 2) | 0)) : 2 + ((rnd() * 3) | 0);
    let cur = sp0 ? sc.pl : pickW([sc.pl ?? -1], (k) => [1, 3, 3, 0][tier(k)]);
    if (shot && !sp0 && cur == sc.pl) cur = pickW([sc.pl], (k) => 1);
    const chain = [cur];
    for (let j = 0; j < n; j++) {
      let nx;
      if (shot && j == n - 1) nx = sc.pl;
      else {
        // Les passes vont surtout vers l'avant : un joueur plus reculé que le porteur est beaucoup moins choisi.
        const from = chain[chain.length - 1],
          tA = tm(A),
          fx0 = pos(tA, from, 0)[0];
        nx = pickW([from, ...(shot ? [sc.pl] : [])], (k) => (1 + tier(k) * 1.2) * (pos(tA, k, 0)[0] >= fx0 - 0.03 ? 1.6 : 0.2));
      }
      chain.push(nx);
    }
    if (sc.k == 'block' || (!shot && chain.length < 3 && !fast))
      chain.push(pickW([chain[chain.length - 1]], (k) => tier(k) + 1));
    segs.push({ k: 'rec', a: chain[0], d: 0.35 * f });
    for (let j = 0; j < chain.length - 1; j++)
      segs.push({ k: 'pass', a: chain[j], b: chain[j + 1], d: (fast ? 0.38 : 0.52) * f, h: 1 + rnd() * 2 });
    const gx = goalOf(A),
      dd = dirOf(A);
    if (shot) {
      const spot = sc.pen
        ? [gx - dd * 0.105, 0.5]
        : sc.fk
          ? [gx - dd * (0.2 + 0.04 * rnd()), 0.5 + (rnd() < 0.5 ? -1 : 1) * (0.04 + 0.1 * rnd())]
          : [gx - dd * (0.13 + 0.05 * rnd()), 0.5 + (rnd() < 0.5 ? -1 : 1) * (0.07 + 0.12 * rnd())];
      let ty, tz;
      if (sc.o == 'goal') {
        ty = 0.5 + (rnd() < 0.5 ? -1 : 1) * (0.022 + 0.026 * rnd());
        tz = 0.4 + 1.7 * rnd();
      } else if (sc.o == 'save') {
        ty = 0.5 + (rnd() < 0.5 ? -1 : 1) * 0.03 * rnd();
        tz = 0.6 + 1 * rnd();
      } else {
        if (rnd() < 0.5) {
          ty = 0.5 + (rnd() < 0.5 ? -1 : 1) * (0.075 + 0.06 * rnd());
          tz = 0.5 + 1.6 * rnd();
        } else {
          ty = 0.5 + (rnd() - 0.5) * 0.08;
          tz = 3 + 1.2 * rnd();
        }
      }
      const fl = !!sc.fl && onT && ST.anfl !== 0;
      segs.push({ k: 'wind', a: sc.pl, d: (fl ? 1.25 : 0.6) * f, spot, fl, fk: sc.fxk });
      segs.push({ k: 'shot', a: sc.pl, d: 0.72 * f, t: [gx, ty, tz], o: sc.o, spot, fl });
      segs.push({
        k: 'res',
        a: sc.pl,
        d: (sc.o == 'goal' ? 2.1 : sc.o == 'save' ? 1.3 : 1.0) * f,
        t: [gx, ty, tz],
        o: sc.o,
        spot,
        gf: sc.gf,
        gn: sc.gn,
      });
    } else {
      const by = pickW([0], (k) => 1 + { GK: 0, DEF: 1, MID: 2, ATT: 3 }[slots(tm(D).form)[k]], D);
      segs.push({
        k: 'steal',
        a: chain[chain.length - 1],
        by,
        d: 0.4 * f,
        fn: sc.k == 'block' ? sc.fn : null,
      });
      segs.push({ k: 'hold', d: (fast ? 0.12 : 0.3) * f });
    }
    return { segs, chain, A, D, shot, onT };
  }
  /* ---------- cycle d’une scène ---------- */
  // Photographie les positions (pour le rejeu).
  function snap() {
    return {
      pos: st.pos.map((a) => a.map((q) => q.slice())),
      ang: st.ang.map((a) => a.slice()),
      ball: { ...st.ball },
      own: st.own,
      hold: st.hold && { ...st.hold },
      half: st.half,
    };
  }
  // Restaure une photographie de positions.
  function restore(s) {
    st.pos = s.pos.map((a) => a.map((q) => q.slice()));
    st.ang = s.ang.map((a) => a.slice());
    st.ball = { ...s.ball };
    st.own = s.own;
    st.hold = s.hold && { ...s.hold };
    st.half = s.half;
  }
  // Démarre une scène animée.
  function startScene(sc, replay) {
    st.sawSc = 1;
    st.cur = sc;
    st.plan = planOf(sc);
    st.si = -1;
    st.t = 0;
    st.rp = !!replay;
    st.aura = null;
    st.dive = 0;
    st.ban = null;
    st.ko = 0;
    if (!replay) {
      const h = sc.h2 ? 1 : 0;
      if (h != st.half) st.half = h;
      st.p0 = snap();
      const M = st.M;
      M.vmin = sc.min;
      st.stall = sc.k == 'build' && !sc.bn ? (st.stall || 0) + 1 : 0;
      ui();
    }
    nextSeg();
  }
  // Passe au segment suivant d'une scène (passe, course, tir…).
  function nextSeg() {
    const p = st.plan;
    st.si++;
    st.t = 0;
    if (st.si >= p.segs.length) return endScene();
    const g = p.segs[st.si];
    st.seg = g;
    g.b0 = { ...st.ball };
    g.ready = 0;
    enterSeg(g);
  }
  // Vue 3D par défaut ; la vue 2D n'apparaît que quand le match s'enlise (3 phases de construction de suite sans occasion).
  const view3d = () => FULL && ST.an3d !== 0 && (st.rp || (st.stall || 0) < 3);
  // Début d'un segment : initialise le mouvement.
  function enterSeg(g) {
    const sc = st.cur,
      A = st.plan.A;
    if (g.k == 'rec') {
      st.own = A;
      st.hold = null;
    }
    if (g.k == 'wind') {
      if ((sc.pen || sc.fk) && !st.rp)
        st.ban = { txt: sc.pen ? 'PENALTY' : 'COUP FRANC', sub: pname(A, g.a), t: 1.4, c: '#ffd23f' };
      if (FULL && (sc.o != 'miss' || sc.fl) && ST.an3d !== 0) {
        st.v3 = 1;
        if (st.vk < 0.5) st.flash = 0.35;
      }
      if (g.fl) {
        st.aura = { t: A, k: g.a, s: 0, fk: g.fk };
        if ((g.fk == 'smog' || g.fk == 'ionic') && g.spot) {
          // Téléportation : le tireur quitte sa place et réapparaît à son point de tir.
          const q0 = st.pos[A][g.a],
            bk = clamp(g.spot[0] - dirOf(A) * 0.3, 0.06, 0.94),
            by = clamp(g.spot[1] + (g.spot[1] < 0.5 ? 0.22 : -0.22), 0.1, 0.9);
          // Le tireur part d'un point éloigné (en arrière et sur le côté) puis réapparaît d'un coup à son point de tir.
          q0[0] = bk;
          q0[1] = by;
          st.aura.from = [bk, by];
          st.aura.to = g.spot;
        }
        if (!st.rp && ST.ancut >= 1) {
          showCut('fluid', sc);
        }
      }
      amb.event('shot');
    }
    if (g.k == 'shot') {
      amb.event('shot2');
      if (!st.rp) tone2(260, 0.12);
    }
    if (g.k == 'res') {
      const o = g.o;
      st.aura = null;
      if (g.gf && !st.rp) st.ban = { txt: 'FLUIDE !', sub: g.gn + ' (' + tm(st.plan.D).name + ')', t: 1.8, c: st.kit.gk[st.plan.D] };
      if (!st.rp) reveal(sc, true);
      if (o == 'goal') {
        st.cheer = 3;
        amb.event('goal');
        if (!st.rp) {
          sfx('goal');
          setTimeout(() => {
            if (st.cur === sc && !st.rp && ST.ancut >= 1) showCut('goal', sc);
          }, 650);
        }
      } else if (o == 'save') {
        amb.event('save');
        st.cheer = 0.8;
        if (!st.rp && ST.ancut >= 2)
          setTimeout(() => {
            if (st.cur === sc) showCut('save', sc);
          }, 500);
      } else amb.event('miss');
    }
    if (g.k == 'steal') {
      if (sc.bn && !st.rp) st.ban = { txt: sc.bn, sub: sc.sub, t: 1.8, c: sc.bc };
      if (sc.card == 'x' && !st.rp) st.gone.add(sc.tm + '_' + sc.kk);
      if (g.fn && !st.rp)
        st.ban = {
          txt: 'FLUIDE !',
          sub: g.fn + ' (' + tm(st.plan.D).name + ')',
          t: 1.6,
          c: st.kit.c[st.plan.D],
        };
    }
  }
  // Petit son pendant une scène.
  function tone2(f, d) {
    try {
      if (ST.snd && ST.sm && AX.c) tone(f, 0, d, 'triangle', 0.3);
    } catch (e) {}
  }
  // Affiche le score et le journal au bon moment de la scène.
  function reveal(sc, full) {
    const M = st.M;
    M.vsc = sc.sc;
    M.vn = sc.n1;
    M.vst = sc.st;
    M.vmin = sc.min;
    ui();
  }
  // Fin d'une scène : mise à jour du score, célébration éventuelle.
  function endScene() {
    const sc = st.cur,
      M = st.M;
    if (st.rp) {
      st.rpl = 0;
      st.rp = false;
      if (st.live) restore(st.live);
      st.live = null;
      st.cur = null;
      st.v3 = 0;
      st.aura = null;
      hud();
      return;
    }
    if (!sc.shot && sc.k != 'shot') reveal(sc);
    if (sc.k == 'shot') st.last = { sc, plan: st.plan, p0: st.p0 };
    if (sc.k == 'shot') hud();
    st.cur = null;
    st.v3 = 0;
    st.aura = null;
    st.dive = 0;
    if ((sc.last == 1 && !M.done) || (sc.last == 1 && M.min == 45)) {
      st.half = 1;
      st.ko = 1;
      st.hold = null;
      st.own = 1;
      st.ban = { txt: 'MI-TEMPS', sub: 'The teams change ends', t: 99, c: '#ffd23f' };
      sfx('whistle');
    }
    if (sc.last == 2) {
      st.ban = { txt: 'FULL TIME', sub: sc.sc.join(' - '), t: 99, c: '#ffd23f' };
      sfx('whistle');
    }
    if (sc.last >= 3) {
      st.ban = [0, 0, 0, { txt: 'PROLONGATION', sub: 'Golden goal: first to score wins', t: 3.5 }, { txt: 'MI-TEMPS', sub: 'Extra time: 10 more minutes', t: 3.5 }, { txt: 'PENALTIES', sub: 'No goal in extra time', t: 3.5 }, { txt: 'GOLDEN GOAL', sub: sc.sc.join(' - '), t: 99 }][sc.last];
      st.ban.c = '#ffd23f';
      sfx('whistle');
    }
    if (!st.Q.length && !st.rpq) drain();
  }
  /* ---------- boucle ---------- */
  function running() {
    return st.M && (V.iv || st.fin || st.rpl) && !st.cutEnd;
  }
  // Boucle d'affichage : appelée environ 60 fois par seconde pour dessiner le match.
  function frame(now) {
    st.raf = 0;
    if (!conn() || !on()) {
      return;
    }
    const dt0 = Math.min(0.1, (now - st.lastT) / 1000);
    if (lite() && dt0 < 1 / 30 - 0.002) {
      st.raf = requestAnimationFrame(frame);
      return;
    }
    st.lastT = now;
    const dt = dt0;
    st.tm += dt;
    try {
      update(dt);
      draw();
    } catch (e) {
      console.error('MAN', e);
    }
    st.raf = requestAnimationFrame(frame);
  }
  // Fait avancer la simulation d'un petit pas de temps.
  function update(dt) {
    const M = st.M;
    // Fin de match : on laisse « FIN DU MATCH » à l'écran quelques secondes avant le résultat.
    if (M && M.done && st.sawSc && !st.cur && !st.Q.length && !st.cutEnd && !st.rpl) {
      if (st.hold == null) st.hold = 3.5;
      else if (st.hold > 0) {
        st.hold -= dt;
        if (st.hold <= 0) {
          st.hold = 0;
          render();
        }
      }
    }
    if (V.iv) st.fin = 0;
    if (!st.cur && st.rpq && !st.Q.length && st.last && !st.cutEnd) {
      st.rpq = 0;
      st.live = snap();
      restore(st.last.p0);
      st.rpl = 1;
      startScene(st.last.sc, true);
    }
    const run = running();
    if (run) {
      if (!st.cur && st.Q.length) startScene(st.Q.shift());
      if (st.cur) {
        st.t += dt * (st.rp ? 0.7 : 1);
        const g = st.seg;
        if (g) {
          seg(g, Math.min(1, st.t / g.d), dt);
          if (st.t >= g.d) nextSeg();
        }
      }
    }
    if (st.cheer > 0) st.cheer -= dt;
    if (st.flash > 0) st.flash -= dt;
    if (st.ban && st.ban.t < 90) st.ban.t -= dt;
    if (st.ban && st.ban.t <= 0) st.ban = null;
    if (st.ban && st.ban.t > 90 && st.cur) st.ban = null;
    if (st.M && st.M.rd) st.gone.forEach((kk) => { if ((st.M.rd[kk] || 0) <= st.M.min) st.gone.delete(kk); });
    moveAll(dt, run);
    if (st.aura) {
      // L'animation du Fluide attend la fin de l'écran de présentation du joueur.
      if (!st.cutEnd) st.aura.s += dt;
      const a = st.aura;
      if (a.from && !a.done && a.fk == 'ionic') {
        // Vague Ionique : le tireur file à une vitesse phénoménale et laisse une traînée d'éclairs.
        if (a.s >= 0.25) {
          const u = Math.min(1, (a.s - 0.25) / 0.3),
            e = u * u * (3 - 2 * u),
            q = st.pos[a.t][a.k];
          q[0] = a.from[0] + (a.to[0] - a.from[0]) * e;
          q[1] = a.from[1] + (a.to[1] - a.from[1]) * e;
          (a.tr = a.tr || []).push([q[0], q[1], a.s]);
          if (u >= 1) a.done = 1;
        }
      } else if (a.from && !a.done && a.s >= 0.3) {
        a.done = 1;
        const q = st.pos[a.t][a.k];
        q[0] = a.to[0];
        q[1] = a.to[1];
      }
    }
    st.fx = st.fx.filter((f) => (f.t -= dt) > 0);
    const sh = st.v3 || view3d() ? 1 : 0;
    st.vk += (sh - st.vk) * (1 - Math.exp(-dt * 5));
  }
  /* ---------- ballon selon le segment ---------- */
  // Convertit une position du terrain en mètres pour la vue 3D (105 × 68).
  const P3 = (x, y) => [(x - 0.5) * 105, (y - 0.5) * 68];
  // Mouvement du ballon pendant un segment de scène.
  function seg(g, u, dt) {
    const A = st.plan.A,
      D = st.plan.D,
      b = st.ball;
    if (g.k == 'rec') {
      const to = st.pos[A][g.a],
        e = eio(u);
      b.x = lerp(g.b0.x, to[0], e);
      b.y = lerp(g.b0.y, to[1], e);
      b.z = Math.sin(Math.PI * u) * 0.5;
      st.own = A;
      if (u >= 1) st.hold = { t: A, k: g.a };
    } else if (g.k == 'pass') {
      const to = st.pos[A][g.b],
        e = eio(u),
        sx = g.b0.x,
        sy = g.b0.y;
      b.x = lerp(sx, to[0] + dirOf(A) * 0.01, e);
      b.y = lerp(sy, to[1], e);
      b.z = Math.sin(Math.PI * u) * g.h;
      st.own = A;
      st.hold = u < 0.15 ? { t: A, k: g.a } : u > 0.9 ? { t: A, k: g.b } : null;
      if (u >= 1) {
        st.hold = { t: A, k: g.b };
        b.z = 0;
      }
    } else if (g.k == 'wind') {
      const q = st.pos[A][g.a];
      b.x = q[0] + dirOf(A) * 0.012;
      b.y = q[1];
      b.z = 0;
      st.own = A;
      st.hold = { t: A, k: g.a };
    } else if (g.k == 'shot') {
      const q = g.spot,
        e = u,
        tx = g.t[0],
        ty = g.t[1],
        tz = g.t[2],
        ox = g.o == 'goal' ? dirOf(A) * 0.012 : 0;
      const sx = g.b0.x,
        sy = g.b0.y;
      b.x = lerp(sx, tx + ox, e);
      b.y = lerp(sy, ty, e);
      b.z = lerp(0.3, tz, e) + Math.sin(Math.PI * e) * (g.o == 'miss' && g.t[2] > 2.8 ? 2.5 : 0.7);
      st.hold = null;
      st.own = A;
      st.dive = g.o == 'miss' ? 0.3 : 1;
    } else if (g.k == 'res') {
      const tx = g.t[0],
        ty = g.t[1];
      if (g.o == 'goal') {
        const e = 1 - Math.pow(1 - u, 2);
        b.x = tx + dirOf(A) * (0.012 + 0.01 * e);
        b.y = ty;
        b.z = Math.max(0, lerp(g.t[2], 0, Math.min(1, u * 2)));
      } else if (g.o == 'save') {
        const q = st.pos[D][0];
        b.x = q[0];
        b.y = q[1];
        b.z = 0.9;
        st.hold = { t: D, k: 0 };
        st.own = D;
      } else {
        b.x = tx + dirOf(A) * 0.05 * u;
        b.y = ty + (ty - 0.5) * u * 0.9;
        b.z = Math.max(0, g.t[2] * (1 - u));
      }
      if (g.o == 'goal' && u > 0.3) st.dive = 1;
    } else if (g.k == 'steal') {
      const to = st.pos[D][g.by],
        e = eio(u);
      b.x = lerp(g.b0.x, to[0], e);
      b.y = lerp(g.b0.y, to[1], e);
      b.z = Math.sin(Math.PI * u) * 0.6;
      if (u >= 1) {
        st.own = D;
        st.hold = { t: D, k: g.by };
      }
    } else if (g.k == 'hold') {
      const h = st.hold;
      if (h) {
        const q = st.pos[h.t][h.k];
        b.x = q[0];
        b.y = q[1];
        b.z = 0;
      }
    }
    if ((!lite() && !st.rp) || !lite()) {
      st.trail.push([b.x, b.y, st.own]);
      if (st.trail.length > 16) st.trail.shift();
    }
  }
  /* ---------- déplacement des joueurs ---------- */
  // Position cible d'un joueur selon la situation (attaque, défense).
  function target(t, k) {
    const M = st.M,
      T = tm(t),
      q = pos(T, k, 0),
      d = dirOf(t),
      atk = st.own == t,
      b = st.ball,
      cur = st.cur,
      g = cur && st.seg,
      A = cur ? st.plan.A : -1;
    if (st.ko || (!cur && !st.hold && !st.Q.length)) return koPos(t, k);
    const ballU = d > 0 ? b.x : 1 - b.x;
    let u,
      y = q[1];
    if (k == 0) {
      u = 0.035 + (ballU > 0.75 ? 0.05 : 0);
      y = 0.5 + (b.y - 0.5) * 0.16;
    } else {
      // Défenseurs : ligne plus basse (ils montent peu), réglable avec la consigne « Ligne défensive ».
      const isD = slots(T.form)[k] == 'DEF';
      u = q[0] * (atk ? (isD ? 1.02 : 1.18) : 0.88) + (atk ? (isD ? 0.01 : 0.06) : -0.02) + (ballU - 0.5) * (isD ? 0.15 : 0.26);
      if (isD) u = Math.min(u + ((typeof tiV == 'function' ? tiV(T, 'dl') : 1) - 1) * 0.035, atk ? 0.4 : 0.34);
      y = 0.5 + (q[1] - 0.5) * (atk ? 1.05 : 0.92) + (b.y - 0.5) * 0.2;
    }
    u = clamp(u, 0.03, 0.95);
    let x = d > 0 ? u : 1 - u;
    if (cur && g) {
      
      if (t == A && g.k == 'pass' && k == g.b) {
        x += d * 0.05;
      }
      if (t == A && (g.k == 'wind' || g.k == 'shot' || g.k == 'res') && k == g.a) {
        return g.spot;
      }
      if (t == A && g.k == 'rec' && k == g.a) {
        return [b.x, b.y];
      }
      if (t == A && g.k == 'pass' && k == g.a) {
        return [x + d * 0.025, y];
      }
      if (t != A && (g.k == 'shot' || g.k == 'res' || g.k == 'wind') && k == 0) {
        const gx = goalOf(A);
        const yy = g.t ? clamp(g.t[1], 0.42, 0.58) : 0.5;
        return [gx == 1 ? 0.985 : 0.015, g.k == 'wind' ? 0.5 : yy];
      }
      if (g.k == 'steal' && t != A && k == g.by) {
        return [b.x, b.y];
      }
    }
    return [x, y];
  }
  // Déplace tous les joueurs vers leur position cible.
  function moveAll(dt, run) {
    const M = st.M,
      b = st.ball;
    if (!M) return;
    const press = [null, null];
    for (let t = 0; t < 2; t++) {
      if (st.own == t || st.ko) continue;
      let lst = [];
      for (let k = 1; k < 7; k++) {
        const p = st.pos[t][k];
        lst.push([k, (p[0] - b.x) ** 2 + (p[1] - b.y) ** 2]);
      }
      lst.sort((a, c) => a[1] - c[1]);
      press[t] = lst.slice(0, 2).map((z) => z[0]);
    }
    for (let t = 0; t < 2; t++)
      for (let k = 0; k < 7; k++) {
        if (st.aura && st.aura.from && !st.aura.done && st.aura.t == t && st.aura.k == k) continue;
        let tg = target(t, k);
        if (
          press[t] &&
          press[t].includes(k) &&
          st.cur &&
          !(st.seg && (st.seg.k == 'shot' || st.seg.k == 'res' || st.seg.k == 'wind'))
        ) {
          tg = [lerp(tg[0], b.x, 0.7), lerp(tg[1], b.y, 0.7)];
        }
        const p = st.pos[t][k];
        let dx = tg[0] - p[0],
          dy = tg[1] - p[1];
        const gk = k == 0,
          div = st.dive && gk && st.cur && t == st.plan.D,
          gl = st.aura && st.aura.fk == 'bubble' && st.aura.t == t && st.aura.k == k,
          rate = div || gl ? 9 : st.cur ? 3.4 : 2.6,
          mx = (div ? 0.55 : gl ? 0.45 : 0.16) * dt,
          ds = Math.hypot(dx, dy * 0.65);
        const f = Math.min(1 - Math.exp(-dt * rate), Math.min(1, ds ? (mx * (div ? 1 : 1.2)) / ds : 1));
        p[0] += dx * f;
        p[1] += dy * f;
        const sp = (Math.hypot(dx, dy) * f) / (dt || 1);
        let want = sp > 0.02 ? Math.atan2(dx, dy * 0.65) : null;
        if (
          want == null ||
          (st.cur && st.seg && (st.seg.k == 'wind' || st.seg.k == 'shot') && t == st.plan.A && k == st.seg.a)
        )
          want = null;
        const pl = P3(p[0], p[1]);
        if (want == null) {
          const bb = P3(b.x, b.y);
          
          if (
            st.cur &&
            st.seg &&
            (st.seg.k == 'wind' || st.seg.k == 'shot') &&
            t == st.plan.A &&
            k == st.seg.a
          ) {
            const gxw = goalOf(t) ? 52.5 : -52.5;
            want = Math.atan2(gxw - pl[0], 0 - pl[1]);
          } else want = Math.atan2(bb[0] - pl[0], bb[1] - pl[1]);
        }
        want = Math.atan2(Math.sin(want), Math.cos(want));
        const a0 = st.ang[t][k] || 0;
        let da = Math.atan2(Math.sin(want - a0), Math.cos(want - a0));
        st.ang[t][k] = a0 + da * Math.min(1, dt * 7);
      }
  }
  /* ---------- rendu 2D ---------- */
  // Convertit une position du terrain (0 à 1) en pixels.
  const PX = (x, y) => [GEO.mx + x * (W - 2 * GEO.mx), GEO.my + y * (H - 2 * GEO.my)];
  // Dessine le décor fixe (terrain, tribunes, supporters) une seule fois, puis le garde en mémoire.
  function bgLayer() {
    const key = planetOf(st.M) + '|' + st.kit.c.join() + '|' + lite() + '|' + st.half + '|' + (typeof tifoOk == 'function' && tifoOk(st.M) ? 1 : 0);
    if (st.bg && st.bgk == key) return st.bg;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const c = cv.getContext('2d'),
      th = st.th,
      r = mul(hash(planetOf(st.M)));
    const { mx, my } = GEO,
      pw = W - 2 * mx,
      ph = H - 2 * my;
    c.fillStyle = th.sky;
    c.fillRect(0, 0, W, H);
    const cr = [st.kit.c[0], st.kit.c[1], '#ffffff', st.kit.c2[0], shade(th.sky, 2.4)];
    const stand = (y0, h, flip) => {
      const g = c.createLinearGradient(0, y0, 0, y0 + h);
      g.addColorStop(0, shade(th.sky, flip ? 1.5 : 0.8));
      g.addColorStop(1, shade(th.sky, flip ? 0.8 : 1.5));
      c.fillStyle = g;
      c.fillRect(0, y0, W, h);
      const step = lite() ? 11 : 8;
      for (let j = 0; j * step < h - 4; j++)
        for (let i = 0; i * step < W - 8; i++) {
          c.fillStyle = cr[(r() * cr.length) | 0];
          c.globalAlpha = 0.3 + 0.5 * r();
          c.beginPath();
          c.arc(6 + i * step, y0 + 5 + j * step, 2.4, 0, 7);
          c.fill();
        }
      c.globalAlpha = 1;
    };
    stand(0, my - 6, 0);
    stand(H - my + 6, my - 6, 1);
    /* panneaux publicitaires */
    c.fillStyle = '#0a0c22';
    c.fillRect(mx, my - 8, pw, 7);
    c.fillRect(mx, H - my + 1, pw, 7);
    c.font = `700 7px ${FNT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? st.kit.c[0] : st.kit.c[1];
      c.fillRect(mx + (i * pw) / 10 + 2, my - 7, pw / 10 - 4, 5);
      c.fillRect(mx + (i * pw) / 10 + 2, H - my + 2, pw / 10 - 4, 5);
    }
    const ns = 14;
    for (let i = 0; i < ns; i++) {
      c.fillStyle = th.g[i % 2];
      c.fillRect(mx + (i * pw) / ns, my, pw / ns + 1, ph);
    }
    c.strokeStyle = th.l;
    c.lineWidth = 3;
    c.globalAlpha = 0.85;
    const rr = (x0, y0, x1, y1) => {
      const a = PX(x0, y0),
        b = PX(x1, y1);
      c.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    };
    rr(0, 0, 1, 1);
    const t1 = PX(0.5, 0),
      t2 = PX(0.5, 1);
    c.beginPath();
    c.moveTo(t1[0], t1[1]);
    c.lineTo(t2[0], t2[1]);
    c.stroke();
    const cc = PX(0.5, 0.5);
    c.beginPath();
    c.ellipse(cc[0], cc[1], ph * 0.15 * (pw / ph > 1 ? 1 : 1), ph * 0.16, 0, 0, 7);
    c.stroke();
    for (const sd of [0, 1]) {
      const x0 = sd,
        sg = sd ? -1 : 1;
      rr(x0, 0.5 - 0.2965, x0 + sg * 0.157, 0.5 + 0.2965);
      rr(x0, 0.5 - 0.1345, x0 + sg * 0.052, 0.5 + 0.1345);
      const pn = PX(x0 + sg * 0.105, 0.5);
      c.beginPath();
      c.arc(pn[0], pn[1], 3, 0, 7);
      c.fillStyle = th.l;
      c.fill();
    }
    c.globalAlpha = 1;
    for (const sd of [0, 1]) {
      const a = PX(sd ? 1 : 0, 0.5 - 0.054),
        b = PX(sd ? 1 : 0, 0.5 + 0.054),
        dx = sd ? 18 : -18;
      c.fillStyle = '#ffffff40';
      c.fillRect(Math.min(a[0], a[0] + dx), a[1], 18, b[1] - a[1]);
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.strokeRect(Math.min(a[0], a[0] + dx), a[1], 18, b[1] - a[1]);
    }
    // Tifo des supporters déployé dans la tribune du haut (js/club.js).
    if (typeof tifoDraw == 'function') tifoDraw(c, st.M, W, H, my);
    st.bg = cv;
    st.bgk = key;
    return cv;
  }
  // Effets d'ambiance du terrain 2D (neige, pluie, éclairs…).
  function drawFx2D(c) {
    const th = st.th,
      f = th.fx;
    if (!f || lite()) return;
    if (!st.pts.length) {
      const r = Math.random;
      for (let i = 0; i < 36; i++)
        st.pts.push({ x: r() * W, y: r() * H, v: 0.3 + r(), s: 1 + r() * 2.5, p: r() * 6 });
    }
    c.save();
    for (const p of st.pts) {
      if (f == 'snow') {
        p.y += p.v * 0.8;
        p.x += Math.sin(st.tm + p.p) * 0.4;
        c.fillStyle = '#ffffffcc';
        c.beginPath();
        c.arc(p.x, p.y, p.s, 0, 7);
        c.fill();
      } else if (f == 'star') {
        c.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.abs(Math.sin(st.tm * 1.4 + p.p))})`;
        c.fillRect(p.x, (p.y % (GEO.my - 10)) + 2, p.s, p.s);
      } else if (f == 'leaf') {
        p.y += p.v * 0.6;
        p.x += Math.sin(st.tm * 1.3 + p.p) * 0.9;
        c.fillStyle = '#8fe27a';
        c.save();
        c.translate(p.x, p.y);
        c.rotate(st.tm + p.p);
        c.fillRect(-3, -1.5, 6, 3);
        c.restore();
      } else if (f == 'ash') {
        p.y -= p.v * 0.5;
        p.x += Math.sin(st.tm + p.p) * 0.3;
        c.fillStyle = '#e6c9a0aa';
        c.fillRect(p.x, p.y, p.s, p.s);
      } else if (f == 'spore' || f == 'swirl') {
        p.y -= p.v * 0.35;
        p.x += Math.cos(st.tm * 0.8 + p.p) * 0.5;
        c.fillStyle = f == 'spore' ? '#c8fff2aa' : '#d7b8ffaa';
        c.beginPath();
        c.arc(p.x, p.y, p.s * 0.8, 0, 7);
        c.fill();
      } else if (f == 'wave') {
        c.strokeStyle = '#ffffff55';
        c.beginPath();
        c.arc(p.x, H - 6, 6 + ((st.tm * 14 + p.p * 9) % 24), Math.PI, 0);
        c.stroke();
      }
      if (p.y > H + 4) p.y = -4;
      if (p.y < -6) p.y = H;
      if (p.x > W + 4) p.x = -4;
      if (p.x < -4) p.x = W + 4;
    }
    if (f == 'bolt') {
      const ph = (st.tm * 0.5) % 3;
      if (ph < 0.14) {
        c.strokeStyle = '#fff6a8';
        c.lineWidth = 3;
        c.beginPath();
        let x = W * (0.15 + 0.7 * (((Math.floor(st.tm / 3) * 37) % 10) / 10)),
          y = 0;
        c.moveTo(x, y);
        while (y < GEO.my - 10) {
          x += (Math.random() - 0.5) * 30;
          y += 14;
          c.lineTo(x, y);
        }
        c.stroke();
        c.fillStyle = '#ffe14a18';
        c.fillRect(0, 0, W, H);
      }
    }
    if (f == 'grid') {
      c.strokeStyle = '#cfe7ff14';
      for (let y = 0; y < H; y += 24) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(W, y);
        c.stroke();
      }
    }
    c.restore();
  }
  // Les supporters s'agitent après un but.
  function crowdCheer(c) {
    if (st.cheer <= 0 || lite()) return;
    const r = mul(5),
      a = Math.min(1, st.cheer);
    for (let i = 0; i < 70; i++) {
      const x = GEO.mx + r() * (W - 2 * GEO.mx),
        top = r() < 0.5,
        y0 = top ? GEO.my - 26 : H - GEO.my + 14,
        j = Math.abs(Math.sin(st.tm * (5 + r() * 5) + i)) * 10;
      c.fillStyle = r() < 0.5 ? st.kit.c[(st.plan && st.plan.A) || 0] : '#fff';
      c.globalAlpha = 0.8 * a;
      c.beginPath();
      c.arc(x, y0 - j * (top ? 1 : -1) * 0.8 + (top ? 0 : 0), 3, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  // Couleur du ballon : celle de l'équipe qui a la possession.
  function ballCol() {
    return st.kit.c[st.own] || '#fff';
  }
  // Téléportation : le tireur est invisible pendant le début de l'effet.
  const tpHidden = (t, k) => !!(st.aura && st.aura.from && st.aura.fk != 'ionic' && st.aura.s >= 0.22 && st.aura.s < 0.38 && st.aura.t == t && st.aura.k == k);
  // Saut du tireur (Vague d'Hektonïa), en hauteur : 0 au sol, environ 1,4 au sommet.
  const jumpY = (t, k) =>
    st.aura && st.aura.fk == 'bubble' && st.aura.t == t && st.aura.k == k ? 1.4 * Math.sin(Math.PI * Math.min(1, st.aura.s / 1.1)) : 0;
  // Dessine l'aura de Fluide autour d'un joueur.
  function drawAura2D(c, p, col, r) {
    const a = st.aura;
    if (!a) return;
    col = FXV[a.fk] || col;
    const s = a.s,
      pulse = 1 + 0.15 * Math.sin(s * 9);
    c.save();
    c.globalCompositeOperation = a.fk == 'smog' ? 'source-over' : 'lighter';
    if (a.fk == 'ionic' && a.from && !a.done && a.s >= 0.25) (a.sp = a.sp || []).push([p[0], p[1], a.s]);
    if (a.fk == 'ionic' && a.sp && a.sp.length > 1)
      [r * 0.9, r * 0.3, -r * 0.4].forEach((oy, hi) => {
        for (let w = 0; w < 2; w++) {
          c.strokeStyle = w ? '#ffffff' : '#dfe9ff';
          c.lineWidth = w ? 2 : 5;
          c.globalAlpha = w ? 0.95 : 0.5;
          c.beginPath();
          a.sp.forEach((q, i) => {
            if (s - q[2] > 0.6) return;
            const x = q[0] + (Math.random() - 0.5) * r * 0.3,
              y = q[1] + oy + (Math.random() - 0.5) * r * 0.4;
            if (i) c.lineTo(x, y);
            else c.moveTo(x, y);
          });
          c.stroke();
        }
        c.globalAlpha = 1;
      });
    // Éclat de téléportation : à l'endroit quitté, puis à l'arrivée.
    if (a.from)
      [
        [PX(a.from[0], a.from[1]), s / 0.6],
        [p, (s - 0.3) / 0.6],
      ].forEach(([pp, u]) => {
        if (u < 0 || u > 1) return;
        const al = 1 - u,
          rd = r * (1.5 + 3.5 * u);
        const g0 = c.createRadialGradient(pp[0], pp[1], rd * 0.1, pp[0], pp[1], rd);
        g0.addColorStop(0, rgba(col, 0.9 * al));
        g0.addColorStop(1, rgba(col, 0));
        c.fillStyle = g0;
        c.beginPath();
        c.arc(pp[0], pp[1], rd, 0, 7);
        c.fill();
      });
    // Bulles qui montent autour du tireur (Vague d'Hektonïa).
    if (a.fk == 'bubble') {
      c.strokeStyle = rgba(col, 0.9);
      c.lineWidth = 2;
      for (let n = 0; n < 9; n++) {
        const u = (s * 0.8 + n / 9) % 1,
          an = n * 2.4 + s,
          rr = r * (0.8 + 0.9 * ((n * 7) % 5) / 5);
        c.globalAlpha = 1 - u;
        c.beginPath();
        c.arc(p[0] + Math.cos(an) * rr, p[1] + r * 0.6 - u * r * 3.4, r * (0.18 + 0.12 * (n % 3)), 0, 7);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    const g = c.createRadialGradient(p[0], p[1], r * 0.4, p[0], p[1], r * 4.2 * pulse);
    g.addColorStop(0, rgba(col, a.fk == 'ionic' ? 0.3 : 0.55));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(p[0], p[1], r * 4.2 * pulse, 0, 7);
    c.fill();
    c.strokeStyle = rgba(col, 0.9);
    c.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      c.beginPath();
      c.arc(p[0], p[1], r * (1.9 + i * 0.8) * pulse, s * 3 + i * 2, s * 3 + i * 2 + Math.PI * 1.2);
      c.stroke();
    }
    for (let n = 0; n < 3; n++) {
      const u = (s * 1.3 + n / 3) % 1;
      c.globalAlpha = 1 - u;
      c.beginPath();
      c.arc(p[0], p[1], r * (1.2 + u * 4), 0, 7);
      c.stroke();
    }
    if (!lite())
      for (let i = 0; i < 8; i++) {
        const an = s * 4 + i * 0.8,
          rr = r * (2 + ((s * 2 + i * 0.37) % 1) * 2);
        c.globalAlpha = 0.9;
        c.fillStyle = '#fff';
        c.fillRect(p[0] + Math.cos(an) * rr, p[1] + Math.sin(an) * rr * 0.8, 2.5, 2.5);
      }
    c.restore();
  }
  // Capitaine sur le terrain de chaque équipe (porte le brassard rouge) : position k dans la composition.
  function capKs() {
    return [0, 1].map((t) => {
      try {
        const T = tm(t),
          c = typeof capOn == 'function' ? capOn(T) : null;
        return c ? T.lu.findIndex((i) => T.sq[i] === c) : -1;
      } catch (e) {
        return -1;
      }
    });
  }
  // DESSINE LES JOUEURS en 2D : rond aux couleurs et au motif du maillot, contour, numéro, brassard.
  function drawPlayers2D(c) {
    const r = Math.max(9, (H - 2 * GEO.my) * 0.036),
      capK = capKs();
    const list = [];
    for (let t = 0; t < 2; t++) for (let k = 0; k < 7; k++) list.push([t, k, st.pos[t][k]]);
    list.sort((a, b) => a[2][1] - b[2][1]);
    for (const [t, k, q] of list) {
      if (st.gone.has(t + '_' + k) || tpHidden(t, k)) continue;
      const p = PX(q[0], q[1]),
        col = k == 0 ? st.kit.gk[t] : st.kit.c[t],
        hold = st.hold && st.hold.t == t && st.hold.k == k;
      c.fillStyle = '#00000040';
      c.beginPath();
      c.ellipse(p[0], p[1] + r * 0.75, r * 0.95, r * 0.4, 0, 0, 7);
      c.fill();
      p[1] -= jumpY(t, k) * r;
      if (hold) {
        c.fillStyle = rgba(col, 0.35);
        c.beginPath();
        c.arc(p[0], p[1], r * 1.85, 0, 7);
        c.fill();
      }
      c.fillStyle = col;
      c.beginPath();
      c.arc(p[0], p[1], r, 0, 7);
      c.fill();
      // Motif du maillot dans le rond (sauf gardien, en maillot uni).
      const pat = k == 0 || !st.kit.p ? 'u' : st.kit.p[t],
        P2 = KP3[pat] || [];
      if (P2.length) {
        c.save();
        c.beginPath();
        c.arc(p[0], p[1], r, 0, 7);
        c.clip();
        P2.forEach((poly, i) => {
          c.fillStyle = pat == 'grad' ? kMix(col, st.kit.c2[t], (i + 1) / 3) : st.kit.c2[t];
          c.beginPath();
          poly.forEach(([u, v], j) => c[j ? 'lineTo' : 'moveTo'](p[0] - r + u * 2 * r, p[1] - r + v * 2 * r));
          c.closePath();
          c.fill();
        });
        c.restore();
      }
      c.beginPath();
      c.arc(p[0], p[1], r, 0, 7);
      c.lineWidth = 5.5;
      c.strokeStyle = '#0a0c2270';
      c.stroke();
      c.lineWidth = 3;
      c.strokeStyle = lum(col) < 110 ? '#ffffff' : '#0a0c22';
      c.stroke();
      const rc = k == 0 ? st.kit.gk2[t] : st.kit.c2[t];
      if (!P2.length && dist(rc, col) > 80) {
        c.strokeStyle = rc;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(p[0], p[1], r * 0.62, 0.3, Math.PI - 0.3);
        c.stroke();
      }
      c.fillStyle = lum(col) > 150 ? '#0a0c22' : '#fff';
      const nn = String(numOf(t, k));
      c.font = `700 ${r * (nn.length > 1 ? 0.78 : 0.95)}px ${FNT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (P2.length) {
        // Contour du numéro pour qu'il reste lisible sur le motif.
        c.lineWidth = Math.max(2, r * 0.22);
        c.strokeStyle = lum(col) > 150 ? '#ffffffcc' : '#0a0c22cc';
        c.strokeText(nn, p[0], p[1] + 1);
      }
      c.fillText(nn, p[0], p[1] + 1);
      // Brassard du capitaine : pastille rouge « C » en haut à droite du rond.
      if (capK[t] === k) {
        const bx = p[0] + r * 0.78,
          by = p[1] - r * 0.78,
          br = Math.max(4.5, r * 0.42);
        c.fillStyle = '#e3262f';
        c.beginPath();
        c.arc(bx, by, br, 0, 7);
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = '#fff';
        c.stroke();
        c.fillStyle = '#fff';
        c.font = `800 ${br * 1.25}px ${FNT}`;
        c.fillText('C', bx, by + 0.5);
      }
      if (st.aura && st.aura.t == t && st.aura.k == k) drawAura2D(c, p, st.kit.c[t], r);
    }
    /* nom du porteur / tireur */
    const sh =
      st.cur && st.seg && ['wind', 'shot'].includes(st.seg.k) ? { t: st.plan.A, k: st.seg.a } : st.hold;
    if (sh && st.cur) {
      const q = st.pos[sh.t][sh.k],
        p = PX(q[0], q[1]);
      c.font = `700 13px ${FNT}`;
      c.textAlign = 'center';
      const nm = pname(sh.t, sh.k).toUpperCase(),
        w = c.measureText(nm).width + 14;
      c.fillStyle = '#0a0c22cc';
      c.fillRect(p[0] - w / 2, p[1] - r - 26, w, 19);
      c.fillStyle = '#fff';
      c.fillText(nm, p[0], p[1] - r - 16);
    }
    return r;
  }
  // Dessine le ballon et sa traînée.
  function drawBall2D(c, r) {
    const b = st.ball,
      p = PX(b.x, b.y),
      z = b.z * 7,
      col = ballCol();
    if (!lite() && st.trail.length > 1) {
      c.lineCap = 'round';
      for (let i = 1; i < st.trail.length; i++) {
        const a = PX(st.trail[i - 1][0], st.trail[i - 1][1]),
          d = PX(st.trail[i][0], st.trail[i][1]);
        c.strokeStyle = st.kit.c[st.trail[i][2]] || '#fff';
        c.globalAlpha = (i / st.trail.length) * 0.45;
        c.lineWidth = r * 0.45;
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.lineTo(d[0], d[1]);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    c.fillStyle = '#00000066';
    c.beginPath();
    c.ellipse(p[0], p[1] + r * 0.35, r * 0.5, r * 0.25, 0, 0, 7);
    c.fill();
    c.fillStyle = rgba(col, 0.4);
    c.beginPath();
    c.arc(p[0], p[1] - z, r * 1.1, 0, 7);
    c.fill();
    const bs = ballSel();
    if (bs) {
      const im = ballImg(bs);
      if (im.complete && im.naturalWidth) {
        c.drawImage(im, p[0] - r * 0.62, p[1] - z - r * 0.62, r * 1.24, r * 1.24);
        return;
      }
    }
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#0b1020';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(p[0], p[1] - z, r * 0.55, 0, 7);
    c.fill();
    c.stroke();
  }
  // Annonce (BUT !, COUP FRANC, FLUIDE !, MI-TEMPS…) : carte discrète en haut à gauche du terrain,
  // qui glisse depuis le bord puis s'efface, pour ne pas cacher l'action (1.51.3.5).
  function banner(c) {
    const b = st.ban;
    if (!b) return;
    if (b.T == null) b.T = b.t;
    const el = b.t > 90 ? 9 : b.T - b.t,
      a = b.t > 90 ? 1 : Math.min(1, b.t * 3),
      k = Math.min(1, el / 0.28),
      e = 1 - Math.pow(1 - k, 3),
      col = b.c || '#ffd23f',
      fs = Math.max(16, H * 0.042),
      fs2 = Math.max(11, H * 0.024);
    c.save();
    c.font = `${fs}px ${FNT}`;
    const w1 = c.measureText(b.txt).width;
    c.font = `700 ${fs2}px ${FNT}`;
    const w2 = c.measureText(b.sub || '').width,
      pw = Math.max(w1, w2) + 40,
      ph = fs + (b.sub ? fs2 + 22 : 18),
      x = 18 - (1 - e) * (pw + 30),
      y = H * 0.13;
    c.globalAlpha = a * (0.35 + 0.65 * e);
    c.fillStyle = '#0a0c22cc';
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, pw, ph, 12);
    else c.rect(x, y, pw, ph);
    c.fill();
    c.fillStyle = col;
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, 6, ph, [12, 0, 0, 12]);
    else c.rect(x, y, 6, ph);
    c.fill();
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.font = `${fs}px ${FNT}`;
    c.fillStyle = col;
    c.fillText(b.txt, x + 20, y + 9);
    if (b.sub) {
      c.font = `700 ${fs2}px ${FNT}`;
      c.fillStyle = '#ffffffe6';
      c.fillText(b.sub, x + 20, y + 13 + fs);
    }
    c.restore();
  }
  // Bandeaux « ÉQUIPE défend » sous le terrain, sur fond sombre pour rester lisibles.
  function sideLabels(c) {
    c.font = `800 15px ${FNT}`;
    c.textBaseline = 'middle';
    for (const side of [0, 1]) {
      const t = dirOf(0) > 0 ? (side == 0 ? 0 : 1) : side == 0 ? 1 : 0;
      const x = side ? W - GEO.mx : GEO.mx,
        tx = tm(t).name.toUpperCase() + ' defending',
        w = c.measureText(tx).width + 44,
        y = H - GEO.my + 6,
        h = 26,
        x0 = side ? x - w : x;
      c.globalAlpha = 1;
      c.fillStyle = '#070a1ce8';
      c.beginPath();
      if (c.roundRect) c.roundRect(x0, y, w, h, 8);
      else c.rect(x0, y, w, h);
      c.fill();
      c.strokeStyle = st.kit.c[t];
      c.lineWidth = 2;
      c.stroke();
      const sx = side ? x - w + 9 : x + 9;
      c.fillStyle = st.kit.c[t];
      c.fillRect(sx, y + h / 2 - 7, 14, 14);
      c.strokeStyle = '#fff';
      c.lineWidth = 1.5;
      c.strokeRect(sx, y + h / 2 - 7, 14, 14);
      c.fillStyle = '#fff';
      c.textAlign = 'left';
      c.fillText(tx, sx + 22, y + h / 2 + 1);
    }
    c.globalAlpha = 1;
  }
  // DESSINE UNE IMAGE du match (2D ou 3D selon l'option).
  function draw() {
    const c = st.c;
    if (!c || !st.M) return;
    size();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    const vk = st.vk;
    if (vk > 0.02) {
      draw3D(c);
    } else {
      c.drawImage(bgLayer(), 0, 0);
      drawFx2D(c);
      crowdCheer(c);
      sideLabels(c);
      const r = drawPlayers2D(c);
      drawBall2D(c, r);
    }
    if (st.flash > 0) {
      c.fillStyle = '#fff';
      c.globalAlpha = clamp(st.flash * 2.5, 0, 0.8);
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    }
    if (st.rp) {
      c.fillStyle = '#ff3b4e';
      c.fillRect(18, 16, 138, 30);
      c.fillStyle = '#fff';
      c.font = `16px ${FNT}`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText('● RALENTI', 30, 31);
    }
    banner(c);
    if (!V.iv && !st.fin && st.M && !st.M.done && !st.rp) {
      c.fillStyle = '#0a0c2280';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff';
      c.font = `${H * 0.09}px ${FNT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(st.M.min ? 'PAUSE' : 'KICK-OFF', W / 2, H / 2);
    }
  }
  /* ---------- rendu 3D maison (aplats facettés) ---------- */
  // Petites fonctions de calcul 3D (soustraction, produit scalaire, normalisation).
  const V3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
  };
  // Caméra 3D : position, visée et projection des points.
  const R3 = {
    cam: [0, 30, 55],
    look: [0, 0, 0],
    setup() {
      const f = V3.norm(V3.sub(this.look, this.cam)),
        r = V3.norm(V3.cross(f, [0, 1, 0])),
        u = V3.cross(r, f);
      this.f = f;
      this.r = r;
      this.u = u;
      this.fl = W * 0.66;
    },
    P(p) {
      const d = V3.sub(p, this.cam),
        z = V3.dot(d, this.f);
      if (z < 0.4) return null;
      const s = this.fl / z;
      return [W / 2 + V3.dot(d, this.r) * s, H / 2 - V3.dot(d, this.u) * s, z];
    },
    box(list, cx, cy, cz, sx, sy, sz, col, ang = 0) {
      const hx = sx / 2,
        hy = sy / 2,
        hz = sz / 2,
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      const v = [
        [-hx, -hy, -hz],
        [hx, -hy, -hz],
        [hx, hy, -hz],
        [-hx, hy, -hz],
        [-hx, -hy, hz],
        [hx, -hy, hz],
        [hx, hy, hz],
        [-hx, hy, hz],
      ].map(([x, y, z]) => [cx + x * ca + z * sa, cy + y, cz - x * sa + z * ca]);
      const mid = [cx, cy, cz];
      [
        [0, 1, 2, 3],
        [5, 4, 7, 6],
        [4, 0, 3, 7],
        [1, 5, 6, 2],
        [3, 2, 6, 7],
        [4, 5, 1, 0],
      ].forEach((q) => {
        let f = q.map((i) => v[i]);
        const n = V3.cross(V3.sub(f[1], f[0]), V3.sub(f[2], f[0])),
          c = [(f[0][0] + f[2][0]) / 2, (f[0][1] + f[2][1]) / 2, (f[0][2] + f[2][2]) / 2];
        if (V3.dot(n, V3.sub(c, mid)) < 0) f = f.reverse();
        list.push({ v: f, c: col });
      });
    },
    flush(ctx, list, lbl, light = [-0.35, 0.9, 0.4]) {
      const out = [];
      for (const f of list) {
        const a = f.v[0],
          b = f.v[1],
          c = f.v[2];
        let n = V3.norm(V3.cross(V3.sub(b, a), V3.sub(c, a)));
        const ctr = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
        if (V3.dot(n, V3.sub(this.cam, ctr)) <= 0) {
          if (!f.two) continue;
          n = n.map((x) => -x);
        }
        const pts = [];
        let ok = true,
          zs = 0;
        for (const p of f.v) {
          const q = this.P(p);
          if (!q) {
            ok = false;
            break;
          }
          pts.push(q);
          zs += q[2];
        }
        if (!ok) continue;
        if (f.im) {
          out.push({ pts, z: zs / pts.length, im: f.im });
          continue;
        }
        out.push({
          pts,
          z: zs / pts.length - (f.zb || 0),
          l: 0.52 + 0.48 * Math.max(0, V3.dot(n, V3.norm(light))),
          c: f.c,
        });
      }
      if (lbl)
        for (const l of lbl) {
          const q = this.P(l.p);
          if (q)
            out.push({
              lb: 1,
              // Les numéros passent devant le motif du maillot (posé avec un biais de 0,5).
              z: q[2] - 0.75,
              q,
              txt: l.txt,
              sz: (l.sz * this.fl) / q[2],
              col: l.col,
              st: l.st,
            });
        }
      out.sort((p, q) => q.z - p.z);
      for (const o of out) {
        // Image posée sur un quadrilatère (tifo des supporters) : coins haut-gauche, haut-droit, bas-gauche.
        if (o.im) {
          const [a, b, , d] = o.pts,
            iw = o.im.naturalWidth || 300,
            ih = o.im.naturalHeight || 80;
          ctx.save();
          ctx.transform((b[0] - a[0]) / iw, (b[1] - a[1]) / iw, (d[0] - a[0]) / ih, (d[1] - a[1]) / ih, a[0], a[1]);
          ctx.drawImage(o.im, 0, 0, iw, ih);
          ctx.restore();
          continue;
        }
        if (o.lb) {
          if (o.sz < 5) continue;
          const sp = txSpr(o.txt, Math.round(o.sz), o.col, o.st);
          ctx.drawImage(sp.c, o.q[0] - sp.w / 2, o.q[1] - sp.h / 2, sp.w, sp.h);
          continue;
        }
        const c = rgb(o.c);
        ctx.fillStyle = `rgb(${(c[0] * o.l) | 0},${(c[1] * o.l) | 0},${(c[2] * o.l) | 0})`;
        ctx.beginPath();
        o.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0a0c2233';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    },
  };
  // DESSINE LA VUE 3D du match (terrain, joueurs en volume, ballon).
  function draw3D(ctx) {
    const th = st.th,
      M = st.M,
      A = st.cur ? st.plan.A : st.own,
      b = st.ball,
      g = st.cur && st.seg,
      X = (x) => (x - 0.5) * 105,
      Z = (y) => (y - 0.5) * 68;
    const bx = X(b.x),
      bz = Z(b.y);
    let tc,
      tl,
      cine = false;
    if (st.cur && g && ['wind', 'shot', 'res'].includes(g.k) && st.plan.shot) {
      cine = true;
      const s = st.pos[A][g.a],
        sx = X(s[0]),
        sz = Z(s[1]),
        gx = goalOf(A) ? 52.5 : -52.5,
        dx = gx - sx,
        dz = 0 - sz,
        l = Math.hypot(dx, dz) || 1;
      tc = [sx - (dx / l) * 9 - (dz / l) * 3, 3.4, sz - (dz / l) * 9 + (dx / l) * 3];
      tl = [
        gx - (dx / l) * 3,
        1.4 + (g.k == 'shot' || g.k == 'res' ? b.z * 0.25 : 0),
        g.k == 'res' || g.k == 'shot' ? Z(b.y) * 0.6 : 0,
      ];
    } else {
      tc = [bx * 0.4, 38, 76];
      tl = [bx * 0.6, 0, -3];
    }
    if (!st.cam) {
      st.cam = [bx * 0.5, 38, 76];
      st.look = [bx * 0.75, 0, -3];
    }
    // CAMÉRA DOUCE (anti-nausée) : ressort amorti. Départ et arrêt progressifs, pas de mouvement sec,
    // et déplacements plus lents qu'avant (plan large 1,3 ; gros plan de tir 2,1).
    if (!st.camv) st.camv = [[0, 0, 0], [0, 0, 0]];
    const w = cine ? 2.1 : 1.3,
      dt = 1 / 60;
    for (let i = 0; i < 3; i++) {
      st.camv[0][i] += (w * w * (tc[i] - st.cam[i]) - 2 * w * st.camv[0][i]) * dt;
      st.camv[1][i] += (w * w * (tl[i] - st.look[i]) - 2 * w * st.camv[1][i]) * dt;
      st.cam[i] += st.camv[0][i] * dt;
      st.look[i] += st.camv[1][i] * dt;
    }
    R3.cam = st.cam;
    R3.look = st.look;
    R3.setup();
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, th.sky);
    gr.addColorStop(1, shade(th.sky, 1.9));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    const ground = [],
      stripes = 14,
      L = 70,
      Wd = 44;
    ground.push({
      v: [
        [-L - 40, -0.05, -Wd - 60],
        [L + 40, -0.05, -Wd - 60],
        [L + 40, -0.05, Wd + 60],
        [-L - 40, -0.05, Wd + 60],
      ].reverse(),
      c: shade(th.g[1], 0.5),
      two: 1,
    });
    for (let i = 0; i < stripes; i++) {
      const x0 = -52.5 + (i * 105) / stripes,
        x1 = x0 + 105 / stripes;
      ground.push({
        v: [
          [x0, 0, -34],
          [x1, 0, -34],
          [x1, 0, 34],
          [x0, 0, 34],
        ],
        c: th.g[i % 2],
        two: 1,
      });
    }
    const line = (pts, w = 0.25) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
          c = pts[i + 1],
          dx = c[0] - a[0],
          dz = c[1] - a[1],
          l = Math.hypot(dx, dz) || 1,
          nx = ((-dz / l) * w) / 2,
          nz = ((dx / l) * w) / 2;
        ground.push({
          v: [
            [a[0] + nx, 0.02, a[1] + nz],
            [c[0] + nx, 0.02, c[1] + nz],
            [c[0] - nx, 0.02, c[1] - nz],
            [a[0] - nx, 0.02, a[1] - nz],
          ],
          c: th.l,
          two: 1,
        });
      }
    };
    line([
      [-52.5, -34],
      [52.5, -34],
      [52.5, 34],
      [-52.5, 34],
      [-52.5, -34],
    ]);
    line([
      [0, -34],
      [0, 34],
    ]);
    const cc = [];
    for (let i = 0; i <= 20; i++)
      cc.push([Math.cos((i / 20) * 6.2832) * 9.15, Math.sin((i / 20) * 6.2832) * 9.15]);
    line(cc);
    for (const s of [-1, 1]) {
      line([
        [s * 52.5, -20.2],
        [s * 36, -20.2],
        [s * 36, 20.2],
        [s * 52.5, 20.2],
      ]);
      line([
        [s * 52.5, -9.2],
        [s * 47, -9.2],
        [s * 47, 9.2],
        [s * 52.5, 9.2],
      ]);
    }
    const objs = [],
      lbl = [],
      r = mul(11),
      crc = [st.kit.c[0], st.kit.c[1], '#ffffff', st.kit.c2[0]];
    const nr = lite() ? 2 : 4,
      ni = lite() ? 16 : 28;
    for (let row = 0; row < nr; row++)
      for (let i = 0; i < ni; i++) {
        const x = -70 + i * (140 / ni),
          c = crc[(r() * crc.length) | 0];
        R3.box(
          objs,
          x,
          1.2 + row * 1.6,
          -46 - row * 2.6,
          (4.4 * 28) / ni,
          1.1 + row * 1.6,
          2.4,
          shade(c, 0.7),
        );
      }
    R3.box(objs, 0, 0.6, -38.5, 112, 1.2, 0.6, shade(th.sky, 1.4));
    // Tifo des supporters tendu sur la tribune (js/club.js).
    if (typeof tifoOk == 'function' && tifoOk(M))
      objs.push({
        v: [
          [-16, 9.6, -49.5],
          [16, 9.6, -49.5],
          [16, 1.1, -43.6],
          [-16, 1.1, -43.6],
        ],
        im: tifoImg(M.tifo),
        two: 1,
      });
    for (const s of [-1, 1]) {
      const gx = s * 52.5;
      R3.box(objs, gx, 1.2, -3.66, 0.3, 2.4, 0.3, '#fff');
      R3.box(objs, gx, 1.2, 3.66, 0.3, 2.4, 0.3, '#fff');
      R3.box(objs, gx, 2.4, 0, 0.3, 0.3, 7.6, '#fff');
      R3.box(objs, gx + s * 1.3, 1.2, 0, 0.12, 2.4, 7.3, '#cfd6ff');
      R3.box(objs, gx + s * 0.65, 2.4, 0, 1.4, 0.1, 7.3, '#cfd6ff');
    }
    const camP = st.cam;
    const capK = capKs();
    for (let t = 0; t < 2; t++)
      for (let k = 0; k < 7; k++) {
        if (tpHidden(t, k)) continue;
        const q = st.pos[t][k],
          x = X(q[0]),
          z = Z(q[1]),
          ang = st.ang[t][k] || 0,
          fx = Math.sin(ang),
          fz = Math.cos(ang),
          col = k == 0 ? st.kit.gk[t] : st.kit.c[t],
          col2 = k == 0 ? st.kit.gk2[t] : st.kit.c2[t];
        const sw = Math.sin(st.tm * 10 + k + t) * 0.3,
          K = 1.4,
          dv = k == 0 && st.dive && st.cur && t == st.plan.D;
        const dy = (dv ? -0.35 : 0) + jumpY(t, k);
        ground.push({
          v: [
            [x - 0.6, 0.03, z - 0.6],
            [x + 0.6, 0.03, z - 0.6],
            [x + 0.6, 0.03, z + 0.6],
            [x - 0.6, 0.03, z + 0.6],
          ],
          c: shade(th.g[0], 0.55),
          two: 1,
        });
        R3.box(
          objs,
          x - fz * 0.3 + fx * sw,
          0.45 * K + dy,
          z + fx * 0.3 + fz * sw,
          0.36,
          0.9 * K,
          0.36,
          '#16183c',
          ang,
        );
        R3.box(
          objs,
          x + fz * 0.3 - fx * sw,
          0.45 * K + dy,
          z - fx * 0.3 - fz * sw,
          0.36,
          0.9 * K,
          0.36,
          '#16183c',
          ang,
        );
        // Maillot complet (motif, col, bras, poignets) ; le gardien garde un maillot uni aux couleurs inversées.
        torso3D(objs, x, 1.35 * K + dy, z, 0.95, 0.9 * K, 0.55, ang, col, k == 0 ? null : st.kit.c2[t], st.kit.c3 ? st.kit.c3[t] : null, k == 0 ? 'u' : st.kit.p ? st.kit.p[t] : 'u', capK[t] === k, sw, camP);
        R3.box(objs, x, 1.98 * K + dy, z, 0.52, 0.5, 0.52, '#f2c9a0', ang);
        if (k != 0) R3.box(objs, x, 1.95 * K + dy + 0.2, z, 0.56, 0.14, 0.56, col2, ang);
        const hold = st.hold && st.hold.t == t && st.hold.k == k;
        if (hold)
          ground.push({
            v: [
              [x - 1.3, 0.04, z - 1.3],
              [x + 1.3, 0.04, z - 1.3],
              [x + 1.3, 0.04, z + 1.3],
              [x - 1.3, 0.04, z + 1.3],
            ],
            c: col,
            two: 1,
          });
        /* numéro dans le dos */
        const dxc = x - camP[0],
          dzc = z - camP[2];
        if (dxc * fx + dzc * fz > 0) {
          const bk = 0.3,
            hi = 1.4 * K + dy + 0.02,
            lc = lum(col) > 150 ? '#0a0c22' : '#ffffff',
            main = cine && st.seg && t == st.plan.A && k == st.seg.a;
          lbl.push({
            p: [x - fx * bk, hi, z - fz * bk],
            txt: String(numOf(t, k)),
            sz: main ? 0.95 : 0.7,
            col: lc,
          });
          if (main || (hold && cine === false && false))
            lbl.push({
              p: [x - fx * bk, hi + 0.78, z - fz * bk],
              txt: pname(t, k).split(' ').slice(-1)[0].toUpperCase(),
              sz: 0.3,
              col: '#fff',
              st: '#0a0c22',
            });
        }
      }
    const bsl = ballSel(),
      bcl = bsl && ballCols(bsl),
      oc = bcl ? bcl[1] : ballCol(),
      by = 0.4 + Math.max(0, b.z);
    R3.box(objs, bx, by, bz, 0.62, 0.62, 0.62, bcl ? oc : '#dfe5f2', st.tm * 3);
    R3.box(objs, bx, by, bz, 0.5, 0.5, 0.5, bcl ? bcl[0] : '#ffffff', st.tm * 3 + 0.8);
    ground.push({
      v: [
        [bx - 0.5, 0.05, bz - 0.5],
        [bx + 0.5, 0.05, bz - 0.5],
        [bx + 0.5, 0.05, bz + 0.5],
        [bx - 0.5, 0.05, bz + 0.5],
      ],
      c: ballCol(),
      two: 1,
    });
    R3.flush(ctx, ground.slice(0, 1 + stripes));
    R3.flush(ctx, ground.slice(1 + stripes));
    R3.flush(ctx, objs, lbl);
    /* encadré transparent avec le nom du porteur du ballon (comme sur Football Manager) */
    try {
      let hk = st.hold ? [st.hold.t, st.hold.k] : null;
      if (!hk && !st.cur) {
        let bd = 1e9;
        for (let k = 0; k < 7; k++) {
          const q = st.pos[A][k];
          if (!q || st.gone.has(A + '_' + k) || tpHidden(A, k)) continue;
          const d = (X(q[0]) - bx) ** 2 + (Z(q[1]) - bz) ** 2;
          if (d < bd) {
            bd = d;
            hk = [A, k];
          }
        }
        if (bd > 60) hk = null;
      }
      if (hk && !(cine && st.seg && st.seg.k == 'wind')) {
        const q = st.pos[hk[0]][hk[1]],
          pp = R3.P([X(q[0]), 3.1 + jumpY(hk[0], hk[1]), Z(q[1])]);
        if (pp) {
          const parts = String(pname(hk[0], hk[1])).split(' '),
            nm = parts.length > 1 ? parts[0][0] + '. ' + parts.slice(1).join(' ') : parts[0];
          ctx.save();
          ctx.font = `600 17px ${FNT}`;
          const tw = ctx.measureText(nm).width + 18,
            bxl = Math.max(4, Math.min(W - tw - 4, pp[0] - tw / 2)),
            byl = Math.max(4, pp[1] - 24);
          ctx.fillStyle = 'rgba(10,12,34,0.5)';
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(bxl, byl, tw, 26, 6) : ctx.rect(bxl, byl, tw, 26);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nm, bxl + tw / 2, byl + 14);
          ctx.restore();
        }
      }
    } catch (e) {}
    /* aura de Fluide autour du tireur (tirs cadrés uniquement) */
    if (st.aura) {
      const a = st.aura,
        q = st.pos[a.t][a.k],
        x = X(q[0]),
        z = Z(q[1]),
        col = FXV[a.fk] || st.kit.c[a.t],
        s = a.s;
      ctx.save();
      ctx.globalCompositeOperation = a.fk == 'smog' ? 'source-over' : 'lighter';
      // Éclats de téléportation (départ puis arrivée) et bulles de la Vague d'Hektonïa.
      if (a.from)
        [
          [X(a.from[0]), Z(a.from[1]), s / 0.6],
          [x, z, (s - 0.3) / 0.6],
        ].forEach(([bx, bz, u]) => {
          if (u < 0 || u > 1) return;
          const al = 1 - u,
            cb = R3.P([bx, 1.2, bz]);
          if (!cb) return;
          const rd = ((2.2 + 3 * u) * R3.fl) / cb[2],
            gb = ctx.createRadialGradient(cb[0], cb[1], rd * 0.1, cb[0], cb[1], rd);
          gb.addColorStop(0, rgba(col, 0.9 * al));
          gb.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = gb;
          ctx.beginPath();
          ctx.arc(cb[0], cb[1], rd, 0, 7);
          ctx.fill();
          if (a.fk != 'ionic')
            for (let n = 0; n < 7; n++) {
              const pb = R3.P([bx + Math.cos(n * 1.3) * u * 2.2, 0.4 + u * 2.6 + n * 0.15, bz + Math.sin(n * 1.3) * u * 2.2]);
              if (!pb) continue;
              ctx.fillStyle = rgba(col, 0.7 * al);
              ctx.beginPath();
              ctx.arc(pb[0], pb[1], Math.max(2, (0.7 * R3.fl) / pb[2]), 0, 7);
              ctx.fill();
            }
        });
      if (a.fk == 'ionic' && a.tr && a.tr.length > 1) {
        // Traînée d'éclairs derrière le tireur lancé à pleine vitesse.
        [0.3, 0.8, 1.3, 1.8].forEach((h, hi) => {
          for (let w = 0; w < 2; w++) {
            ctx.strokeStyle = w ? '#ffffff' : '#dfe9ff';
            ctx.lineWidth = w ? 2 : 6;
            ctx.beginPath();
            let on = false;
            a.tr.forEach((q, i) => {
              const age = s - q[2];
              if (age > 0.6) return;
              const j = (Math.random() - 0.5) * 0.7 * (1 - age),
                pb = R3.P([X(q[0]) + j, h + (Math.random() - 0.5) * 0.4, Z(q[1]) + j]);
              if (!pb) return;
              if (on) ctx.lineTo(pb[0], pb[1]);
              else ctx.moveTo(pb[0], pb[1]);
              on = true;
            });
            ctx.globalAlpha = w ? 0.95 : 0.5;
            ctx.stroke();
          }
        });
        ctx.globalAlpha = 1;
      }
      if (a.fk == 'bubble') {
        ctx.strokeStyle = rgba(col, 0.9);
        ctx.lineWidth = 2;
        for (let n = 0; n < 9; n++) {
          const u = (s * 0.8 + n / 9) % 1,
            an = n * 2.4 + s,
            pb = R3.P([x + Math.cos(an) * (0.8 + ((n * 7) % 5) * 0.12), 0.3 + u * 3.2, z + Math.sin(an) * (0.8 + ((n * 7) % 5) * 0.12)]);
          if (!pb) continue;
          ctx.globalAlpha = 1 - u;
          ctx.beginPath();
          ctx.arc(pb[0], pb[1], Math.max(2, ((0.18 + 0.12 * (n % 3)) * R3.fl) / pb[2]), 0, 7);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      const c0 = R3.P([x, 1.8, z]);
      if (c0) {
        const rad = ((3.4 * R3.fl) / c0[2]) * (1 + 0.1 * Math.sin(s * 9));
        const g2 = ctx.createRadialGradient(c0[0], c0[1], rad * 0.15, c0[0], c0[1], rad);
        g2.addColorStop(0, rgba(col, a.fk == 'ionic' ? 0.28 : 0.5));
        g2.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(c0[0], c0[1], rad, 0, 7);
        ctx.fill();
      }
      for (let n = 0; n < 3; n++) {
        const u = (s * 1.2 + n / 3) % 1,
          rr = 0.8 + u * 3.2,
          pts = [];
        for (let i = 0; i <= 24; i++) {
          const p = R3.P([
            x + Math.cos((i / 24) * 6.2832) * rr,
            0.05 + u * 0.4,
            z + Math.sin((i / 24) * 6.2832) * rr,
          ]);
          if (p) pts.push(p);
        }
        if (pts.length > 3) {
          ctx.strokeStyle = rgba(col, 1 - u);
          ctx.lineWidth = Math.max(1.5, ((5 * R3.fl) / pts[0][2]) * 0.12);
          ctx.beginPath();
          pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.stroke();
        }
      }
      if (!lite())
        for (let i = 0; i < 14; i++) {
          const an = s * 3 + i * 0.9,
            h = ((s * 0.9 + i * 0.173) % 1) * 3.4,
            p = R3.P([x + Math.cos(an) * 1.1, h, z + Math.sin(an) * 1.1]);
          if (p) {
            ctx.fillStyle = '#fff';
            ctx.globalAlpha = 1 - h / 3.4;
            const sz = Math.max(1.5, (0.09 * R3.fl) / p[2]);
            ctx.fillRect(p[0], p[1], sz, sz);
          }
        }
      ctx.restore();
    }
    if (cine) {
      ctx.fillStyle = '#000b';
      ctx.fillRect(0, 0, W, H * 0.085);
      ctx.fillRect(0, H * 0.915, W, H * 0.085);
      if (g) {
        
        ctx.fillStyle = '#fff';
        ctx.font = `${H * 0.034}px ${FNT}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText((numOf(A, g.a) + ' · ' + pname(A, g.a)).toUpperCase(), W * 0.03, H * 0.045);
        ctx.textAlign = 'right';
        ctx.fillStyle = st.kit.c[A];
        ctx.fillText(tm(A).name.toUpperCase(), W * 0.97, H * 0.045);
      }
    }
  }
  /* ---------- splash art plein écran ---------- */
  // Couleurs de peau et de cheveux des petits personnages.
  const SKIN = ['#f2c9a0', '#e0a878', '#c68642', '#8d5524', '#f7d7c4'],
    HAIR = ['#1b1b2b', '#5a3b22', '#e8c25a', '#c9462e', '#3d7ff0', '#a050e0'];
  // Dessine le petit personnage d'un joueur (pour les écrans de célébration).
  function avatar(t, k, col, col2, num, gk) {
    const nm = pname(t, k),
      h = hash(nm),
      sk = SKIN[h % 5],
      hr = HAIR[(h >> 3) % 6],
      style = (h >> 5) % 4;
    const hair =
      style == 0
        ? `<path d="M64 52c4-22 24-30 40-22 14-6 30 6 30 28-12-14-34-18-70-6z" fill="${hr}"/>`
        : style == 1
          ? `<path d="M62 62c-6-30 20-44 46-36 20 4 28 22 22 36-8-14-24-22-68 0z" fill="${hr}"/><circle cx="100" cy="28" r="9" fill="${hr}"/>`
          : style == 2
            ? `<path d="M60 70c-8-44 24-52 44-46 22-4 44 6 38 46-10-22-30-28-82 0z" fill="${hr}"/>`
            : `<path d="M62 60c2-28 30-38 52-28 12 6 16 18 14 28-14-12-38-16-66 0z" fill="${hr}"/><rect x="58" y="56" width="10" height="26" rx="4" fill="${hr}"/>`;
    return `<svg viewBox="0 0 200 240" aria-hidden="true"><path d="M10 240c2-52 36-84 90-84s88 32 90 84z" fill="${col}" stroke="#0a0c22" stroke-width="5"/><path d="M70 160l30 26 30-26" fill="${col2}" stroke="#0a0c22" stroke-width="4"/><rect x="86" y="130" width="28" height="30" rx="8" fill="${sk}" stroke="#0a0c22" stroke-width="4"/><ellipse cx="100" cy="92" rx="38" ry="44" fill="${sk}" stroke="#0a0c22" stroke-width="5"/>${hair}<ellipse cx="86" cy="94" rx="4.5" ry="6" fill="#0a0c22"/><ellipse cx="114" cy="94" rx="4.5" ry="6" fill="#0a0c22"/><path d="M84 84l10 3M116 84l-10 3" stroke="#0a0c22" stroke-width="4" stroke-linecap="round"/><path d="M88 114c8 8 16 8 24 0" fill="none" stroke="#0a0c22" stroke-width="4" stroke-linecap="round"/><text x="100" y="226" text-anchor="middle" font-size="42" fill="${lum(col) > 150 ? '#0a0c22' : '#fff'}" font-family='Bagel Fat One,sans-serif' stroke="#0a0c22" stroke-width="1">${num}</text>${gk ? '<path d="M36 200h128" stroke="#fff" stroke-width="3" opacity=".5"/>' : ''}</svg>`;
  }
  // Ajuste la taille du portrait de l'écran de but : il garde sa grande taille d'origine quelle que soit
// la résolution de la photo (on respecte seulement ses proportions et la largeur de l'écran).
window.phFit = function (im) {
  try {
    const a = im.parentElement,
      w = im.naturalWidth,
      h = im.naturalHeight;
    if (!a || !w || !h) return;
    a.style.aspectRatio = w + '/' + h;
    a.style.height = innerHeight * 0.78 + 'px';
    if (a.getBoundingClientRect().width > innerWidth * 0.5) a.style.height = (innerWidth * 0.5 * h) / w + 'px';
  } catch (e) {}
};
// Portrait du joueur à afficher sur l'écran de but.
  function cutPh(t, k) {
    try {
      const T = tm(t),
        p = T.sq[T.lu[k]];
      return p ? phUrl(p) : '';
    } catch (e) {
      return '';
    }
  }
  // Affiche l'écran de but, d'arrêt ou de Fluide avec le portrait du joueur.
  function showCut(type, sc) {
    if (!FULL) return;
    endCut(true);
    const A = st.plan ? st.plan.A : sc.at,
      D = 1 - A;
    let t = A,
      k = sc.pl,
      big,
      sub;
    if (type == 'goal') {
      big = 'GOAL!';
      sub =
        `${tm(0).name} ${sc.sc[0]} - ${sc.sc[1]} ${tm(1).name}` + (sc.fl ? ' · ' + (sc.fn || 'Flux') : '');
    } else if (type == 'save') {
      t = D;
      k = 0;
      big = 'SAVE!';
      sub = 'in front of ' + pname(A, sc.pl);
    } else {
      big = 'FLUIDE !';
      sub = sc.fn || 'Flux unleashed';
    }
    const col = st.kit.c[t],
      col2 = st.kit.c2[t] === col ? '#ffffff' : st.kit.c2[t],
      e = document.createElement('div');
    e.className = 'ancut ' + (type == 'fluid' ? 'fluid' : '') + (lite() ? ' lite' : '');
    const tcol = type == 'fluid' ? FXV[sc.fxk] || '#7a2cff' : col;
    e.style.setProperty('--tc', tcol);
    e.style.setProperty('--tt', lum(tcol) > 170 ? '#0a0c22' : '#fff');
    let extra = '';
    if (type == 'fluid' || sc.fl) {
      extra = '<div class="ring"></div><div class="ring"></div><div class="ring"></div>';
      if (!lite())
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * 6.28,
            d = 22 + Math.random() * 30;
          extra += `<i class="sp" style="--dx:${Math.cos(a) * d}vmin;--dy:${Math.sin(a) * d}vmin;animation-delay:${Math.random() * 1.2}s"></i>`;
        }
    }
    e.innerHTML = `<div class="rays"></div><div class="dots"></div>${extra}<div class="bA"></div><div class="bB"></div><div class="art${cutPh(t, k) ? ' ph' : ''}">${cutPh(t, k) ? `<img src="${cutPh(t, k)}" alt="" onload="phFit(this)"><b style="background:${col};color:${lum(col) > 150 ? '#0a0c22' : '#fff'}">${numOf(t, k)}</b>` : avatar(t, k, col, col2, numOf(t, k), k == 0)}</div><div class="txt"><span class="big">${big}</span><span class="sub">${sub}</span></div><div class="anpl2"><b>${pname(t, k)}</b><small>${tm(t).name.toUpperCase()} · N° ${numOf(t, k)}</small></div><div class="hint">Click to continue</div>`;
    const end = () => endCut();
    e.addEventListener('click', end);
    document.body.appendChild(e);
    st.cutEl = e;
    st.cutEnd = end;
    st.cutTm = setTimeout(end, type == 'goal' ? 2800 : 2100);
  }
  // Ferme l'écran de célébration.
  function endCut(silent) {
    const e = st.cutEl;
    clearTimeout(st.cutTm);
    st.cutEl = null;
    st.cutEnd = null;
    if (e) e.remove();
  }
  /* ---------- ambiance sonore (foule synthétisée) ---------- */
  // Ambiance sonore du stade (foule synthétisée).
  const amb = {
    g: null,
    f: null,
    s: null,
    on: false,
    can() {
      return ST.snd && ST.anamb !== 0 && ST.vol > 0 && on() && conn();
    },
    start() {
      if (this.g) return true;
      sfxInit();
      if (!AX.c) return false;
      try {
        const c = AX.c,
          n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
          d = n.getChannelData(0);
        let b = 0;
        for (let i = 0; i < d.length; i++) {
          const w = Math.random() * 2 - 1;
          b = (b + 0.02 * w) / 1.02;
          d[i] = b * 3.5;
        }
        const s = c.createBufferSource();
        s.buffer = n;
        s.loop = true;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = st.th.af || 520;
        f.Q.value = 0.6;
        const g = c.createGain();
        g.gain.value = 0;
        s.connect(f);
        f.connect(g);
        g.connect(AX.m);
        s.start();
        this.g = g;
        this.f = f;
        this.s = s;
        return true;
      } catch (e) {
        return false;
      }
    },
    set() {
      if (this.can()) {
        if (this.start()) {
          this.f.frequency.value = st.th.af || 520;
          this.level(0.05);
        }
      } else this.level(0);
    },
    level(x, dur = 0.3) {
      if (!this.g || !AX.c) return;
      const v = this.can() ? x * 1.6 : 0,
        t = AX.c.currentTime;
      this.g.gain.cancelScheduledValues(t);
      this.g.gain.setTargetAtTime(v, t, dur);
    },
    event(k) {
      if (!this.can() || !this.g) return;
      const f0 = st.th.af || 520;
      if (k == 'shot') {
        this.level(0.12, 0.15);
        setTimeout(() => this.level(0.05, 0.5), 1100);
      }
      if (k == 'shot2') {
        this.level(0.16, 0.1);
      }
      if (k == 'goal') {
        this.f.frequency.value = f0 + 200;
        this.level(0.34, 0.1);
        setTimeout(() => {
          this.level(0.05, 1.2);
          this.f.frequency.value = f0;
        }, 2800);
      }
      if (k == 'save') {
        this.level(0.18, 0.1);
        setTimeout(() => this.level(0.05, 0.5), 900);
      }
      if (k == 'miss') {
        this.f.frequency.value = f0 - 160;
        this.level(0.1, 0.1);
        setTimeout(() => {
          this.level(0.05, 0.6);
          this.f.frequency.value = f0;
        }, 700);
      }
    },
  };
  /* ---------- rejeu ---------- */
  // Bouton « Rejouer l'action ».
  function replay() {
    if (!st.last) return;
    if (st.cur || st.Q.length) {
      st.rpq = 1;
      return;
    }
    st.rpq = 1;
  }
  return {
    on,
    lite,
    attach,
    idle,
    busy,
    push,
    flush,
    clk,
    sc,
    lg,
    kit: (M) => (st.M === M && st.kit) || null,
    sts,
    tog,
    pace,
    replay,
    hud,
    ui,
    st,
    init,
    amb,
    thName: () => st.th.n,
    fin: () => {
      st.fin = 1;
    },
    unfin: () => {
      st.fin = 0;
    },
  };
})();
/*MAN-END*/

// Panneau « Tactique » du match : terrain, remplaçants, instructions et rôles (modifiable pendant la pause).
function mtacBox(M) {
  if (M.done) return '';
  return `<div class="mtm" onclick="V.mtc=0;render()"><div class="card mtac" id="mtac" onclick="event.stopPropagation()"><div class="tvh"><b>${!M.min ? 'Pre-match tactics' : 'Match tactics'}</b><span class="mu">${!M.min ? 'Set the team, the strategy and the roles, then start the match.' : V.iv ? 'Pause the match to make changes.' : 'Match paused: make changes then resume.'}</span><button class="p" onclick="V.mtc=0;render()" style="margin-left:auto">${!M.min ? 'Confirm · Go to kick-off' : 'Close ✕ · Back to the match'}</button></div>${tacView()}</div></div>`;
}
// Ouvre ou ferme le panneau tactique (met le match en pause à l’ouverture).
function mtacTog() {
  V.mtc = V.mtc ? 0 : 1;
  if (V.mtc && V.iv) stop();
  V.sel = null;
  render();
}
// COMPOSITIONS avant le coup d'envoi : fenêtre sur l'écran d'animation avec les deux équipes (titulaires placés
// selon leur formation, numéros, remplaçants).
// Vrai si la couleur (#rrggbb) est claire : le texte dessus doit être foncé.
const lnDark = (c) => {
  const h = String(c).replace('#', '');
  return 0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16) > 150;
};
// Fond de la fiche de composition : la moitié de terrain de l'équipe (but à gauche, ligne médiane à droite).
function lnPitch() {
  const X = (x) => (4 + (x / 0.78) * 92).toFixed(2),
    Y = (y) => (8 + y * 84).toFixed(2);
  let st = '';
  for (let i = 0; i < 8; i++) st += `<rect x="${(4 + i * 11.5).toFixed(1)}" y="5" width="11.5" height="90" fill="${i % 2 ? '#1d5a33' : '#216638'}"/>`;
  const L = (a, b, c, d) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  return `<svg class="lnsv" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="100" height="100" fill="#174a2b"/>${st}<g fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="0.7" vector-effect="non-scaling-stroke"><rect x="4" y="5" width="92" height="90"/>${L(X(0.5), 5, X(0.5), 95)}<rect x="4" y="${Y(0.24)}" width="${(X(0.16) - 4).toFixed(2)}" height="${(Y(0.76) - Y(0.24)).toFixed(2)}"/><rect x="4" y="${Y(0.38)}" width="${(X(0.06) - 4).toFixed(2)}" height="${(Y(0.62) - Y(0.38)).toFixed(2)}"/><ellipse cx="${X(0.5)}" cy="50" rx="${((0.1 / 0.78) * 92).toFixed(2)}" ry="13"/><path d="M${X(0.16)} ${Y(0.4)} A7 9 0 0 1 ${X(0.16)} ${Y(0.6)}"/></g><circle cx="${X(0.5)}" cy="50" r="0.9" fill="#fff" fill-opacity=".8"/></svg>`;
}
function lnTeam(t, r) {
  const sq = t.sq || [],
    lu = t.lu || [],
    kt = kitOf(t),
    sn = (n) => {
      const w = String(n).split(' ');
      return w.length > 1 ? w.slice(1).join(' ') : n;
    },
    cs = lu
      .map((li, k) => {
        const p = sq[li];
        if (!p) return '';
        const q = pos(t, k, 0),
          X = 4 + Math.min(1, q[0] / 0.78) * 92,
          Y = 8 + q[1] * 84,
          u = phUrl(p);
        return `<div class="lnp" style="left:${X.toFixed(1)}%;top:${Y.toFixed(1)}%">${u ? `<i style="background-image:url('${u}')"></i>` : '<i></i>'}<span><b style="background:${kt.a};color:${lnDark(kt.a) ? '#0a0c22' : '#fff'}">${pnum(t, p)}</b><em>${sn(p.n)}</em></span></div>`;
      })
      .join(''),
    sb = sq
      .map((p, i) => [p, i])
      .filter(([p, i]) => p && !lu.includes(i) && !p.inj)
      .sort((x, y) => (y[0].o || 0) - (x[0].o || 0))
      .slice(0, 8)
      .map(([p]) => `<div><b>${pnum(t, p)}</b><span>${p.n}</span></div>`)
      .join('');
  return `<div class="lnt"><div class="lnh" style="border-left:6px solid ${kt.a}"><b>${t.name}</b><small>${t.form}</small><span class="lnst" title="Strategy: ${(TSTY[t.sty || 0] || TSTY[0]).n}">${stIc(t.sty || 0, 18)}<em>${(TSTY[t.sty || 0] || TSTY[0]).n}</em></span></div><div class="lnb"><div class="lnf">${lnPitch()}${cs}</div><div class="lns"><h5>Substitutes</h5>${sb || '<span class="mu">—</span>'}</div></div></div>`;
}
function lnUp(M) {
  try {
    return `<div class="lno"><div class="lni">${lnTeam(M.t[0])}${lnTeam(M.t[1])}</div><button class="p" onclick="lnClose()">Continue to tactics</button></div>`;
  } catch (e) {
    return '';
  }
}
// Ferme la fenêtre de compositions ; avant le coup d'envoi, l'écran de tactique complet s'ouvre automatiquement (une fois par match).
function lnClose() {
  V.lnx = 1;
  const M = V.m;
  if (M && !M.min && !M.done && !M.tpre && !V.iv) {
    M.tpre = 1;
    V.mtc = 1;
    V.sel = null;
  }
  render();
}
// Nombre maximal de lignes du journal pendant un match.
const LOGN = 7;
// Bascule l'un des panneaux superposés de l'écran de match (stats, journal, consignes, compo).
function mxp(k) {
  const pin = V.mxpin || (V.mxpin = {});
  if (pin[k]) {
    // Un panneau épinglé se ferme avec son bouton (ou la croix) ; les autres panneaux ne bougent pas.
    delete pin[k];
    if (V.mxp == k) V.mxp = null;
  } else V.mxp = V.mxp == k ? null : k;
  if (V.mxp == k) mxFront(k);
  render();
}
// Passe un panneau au premier plan.
function mxFront(k) {
  (V.mxz || (V.mxz = {}))[k] = (V.mxzn = (V.mxzn || 8) + 1);
}
// Ferme un panneau (même épinglé).
function mxClose(k) {
  if (V.mxpin) delete V.mxpin[k];
  if (V.mxp == k) V.mxp = null;
  render();
}
// Épingle ou désépingle un panneau : épinglé, il garde sa place et reste ouvert quand on utilise les autres boutons.
function mxPin(k) {
  const pin = V.mxpin || (V.mxpin = {});
  if (pin[k]) delete pin[k];
  else {
    pin[k] = 1;
    if (V.mxp == k) V.mxp = null;
  }
  mxFront(k);
  render();
}
// Déplacement libre d'un panneau en le tirant par son titre.
function mxDrag(e, k) {
  if ((V.mxpin || {})[k] || e.target.closest('button') || (e.button != null && e.button > 0)) return;
  const el = e.currentTarget.parentElement,
    host = el.parentElement.getBoundingClientRect(),
    r = el.getBoundingClientRect(),
    ox = e.clientX - r.left,
    oy = e.clientY - r.top,
    h = e.currentTarget;
  mxFront(k);
  el.style.zIndex = V.mxz[k];
  V.mxdg = 1;
  try {
    h.setPointerCapture(e.pointerId);
  } catch (_) {}
  const mv = (ev) => {
      const x = Math.max(0, Math.min(host.width - 60, ev.clientX - host.left - ox)),
        y = Math.max(0, Math.min(host.height - 40, ev.clientY - host.top - oy));
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.right = 'auto';
      (V.mxpos || (V.mxpos = {}))[k] = { x, y };
    },
    up = () => {
      h.removeEventListener('pointermove', mv);
      h.removeEventListener('pointerup', up);
      h.removeEventListener('pointercancel', up);
      V.mxdg = 0;
    };
  h.addEventListener('pointermove', mv);
  h.addEventListener('pointerup', up);
  h.addEventListener('pointercancel', up);
  e.preventDefault();
}
// Panneaux flottants de l'écran de match : déplaçables, épinglables, semi-transparents.
function mxPanels(PNL) {
  const pin = V.mxpin || {},
    ks = ['st', 'lg', 'rg', 'cp'].filter((k) => PNL[k] && (pin[k] || V.mxp == k)),
    W = (document.querySelector('.mxf') || {}).clientWidth || innerWidth,
    pw = Math.min(440, W - 20);
  return ks
    .map((k, i) => {
      const pn = PNL[k](),
        pos = (V.mxpos || {})[k] || { x: Math.max(0, W - pw - 10 - i * 28), y: 62 + i * 28 },
        z = (V.mxz || {})[k] || 8;
      return `<div class="mxp mxp-${k}${pin[k] ? ' pinned' : ''}" style="left:${pos.x}px;top:${pos.y}px;right:auto;z-index:${z}" onpointerdown="mxFront('${k}');this.style.zIndex=V.mxz['${k}']"><div class="mxph" onpointerdown="mxDrag(event,'${k}')" title="${pin[k] ? 'Pinned: won\'t move' : 'Drag to move'}"><b>${pn[0]}</b><span class="mxhb"><button class="mxpin${pin[k] ? ' on' : ''}" onclick="mxPin('${k}')" aria-label="${pin[k] ? 'Unpin' : 'Pin'}" aria-pressed="${pin[k] ? 'true' : 'false'}" title="${pin[k] ? 'Unpin' : 'Pin: keeps the panel in place'}"><svg viewBox="0 0 24 24" width="16" height="16" fill="${pin[k] ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${pin[k] ? 0 : 45}deg)"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/></svg></button><button onclick="mxClose('${k}')" aria-label="Close">✕</button></span></div><div class="mxpb">${pn[1]}</div></div>`;
    })
    .join('');
}
// Page « Match » façon Football Manager : la 3D en plein écran, avec par-dessus un bandeau score/chrono,
// des boutons (Tactiques, Consignes, Stats, Journal, Compo, Menu), un commentaire et les commandes.
function mxView(M, t) {
  const done = M.done && !MAN.busy(),
    kk = MAN.kit(M),
    cc = (i) => {
      const q = kitOf(M.t[i]);
      return kk ? [kk.c[i], kk.c2[i]] : [q.a, q.b];
    },
    chip = (i) => `<i class="mxk" style="background:linear-gradient(90deg,${cc(i)[0]} 55%,${cc(i)[1]} 55%)"></i>`;
  if (done && !V.mxd) {
    V.mxd = 1;
    V.mxp = 'st';
  }
  const bt = (k, ic, l) => `<button class="mxb${V.mxp == k || (V.mxpin || {})[k] ? ' on' : ''}" onclick="mxp('${k}')" title="${l}"><span>${ic}</span><em>${l}</em></button>`,
    pre = !M.min && !V.iv && !M.done,
    sel = (lab, on, opts, cur) => `<label>${lab} <select onchange="${on}">${opts.map((m, i) => `<option value="${i}" ${i == cur ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`,
    PNL = {
      st: () => ['Statistics', `<div id="anst">${statsBox(M)}</div>`],
      lg: () => ['Match log', `<div class="log" id="anlg">${MAN.lg(M).map((l) => `<div>${l}</div>`).join('') || "<div class='mu'>The match hasn't started.</div>"}</div>`],
      rg: () => [
        'Instructions',
        M.done
          ? '<span class="mu">The match is over.</span>'
          : `<div class="ctl">${sel('Mentality', 'me().m=+this.value;me().sty=0;save()', MENT, t.m)}${sel('Pressing', 'me().pr=+this.value;me().sty=0;save()', ['Low', 'Medium', 'High'], t.pr ?? 1)}${foSel()}<span class="mu">Substitutions: ${V.sub}</span></div>${shoutBox(M)}`,
      ],
      cp: () => ['Line-ups', `${pre ? preBar(t) : ''}<div class="lni">${lnTeam(M.t[0])}${lnTeam(M.t[1])}</div>`],
    },
    bar = !M.done
      ? `${V.iv ? `<button class="mxg1" data-fk="mplay2" data-ic="1" onclick="stop();render()">⏸ Pause</button>` : `<button class="mxg1 p" data-fk="mplay2" data-ic="0" onclick="loop();render()">▶ ${M.min ? 'Resume' : 'Kick-off'}</button>`}<select onchange="V.sp=+this.value;if(V.iv)loop()"><option value="0" ${V.sp == 0 ? 'selected' : ''}>Slow</option><option value="1" ${V.sp == 1 ? 'selected' : ''}>Normal</option><option value="2" ${V.sp == 2 ? 'selected' : ''}>Fast</option></select>`
      : MAN.busy()
        ? `<button class="mxg1 p" onclick="MAN.flush();render()">Skip the animation</button>`
        : `<button class="mxg1 p" onclick="cont()">Continue</button>`;
  return `<div class="mxf"><div id="anh"></div>
<div class="mxt"><div class="mxtl">${M.done ? '' : `<button class="mxb${V.mtc ? ' on' : ''}" onclick="mtacTog()" title="Tactics and team"><span>⚙</span><em>Tactics</em></button>${bt('rg', '🎚', 'Instructions')}`}</div>
<div class="mxm"><div class="mxcp" title="${S.ctx == 'C' ? 'Galactik Cup' : 'Galactik League'}"><img src="${S.ctx == 'C' ? LGC : LGL}" alt=""></div><div class="mxs">${M.dby ? `<small>${M.dby == 'C' ? '⚡ CLASSICO' : '🔥 DERBY'}</small>` : ''}<span class="mxn l">${M.t[0].name}${chip(0)}</span><span class="mxsc" id="ansc">${MAN.sc(M)[0]} - ${MAN.sc(M)[1]}</span><span class="mxn r">${chip(1)}${M.t[1].name}</span><span class="mxc" id="anclk">${MAN.clk(M)}</span></div></div>
<div class="mxtr">${bt('st', '📊', 'Stats')}${bt('lg', '📝', 'Log')}${bt('cp', '📋', 'Line-up')}${M.done ? '' : `<button class="mxb" onclick="stop();V.menu=1;render()" title="Pauses the match and opens the main menu."><span>🏠</span><em>Menu</em></button>`}</div></div>
${mxPanels(PNL)}
${pre && !V.lnx && !V.mxp ? lnUp(M) : ''}
<div class="mxcm" id="ancm">${lgR(MAN.lg(M)[0] || '')}</div>
<div class="mxbar">${bar}</div></div>`;
}
// Ancienne vue du terrain (simple) du match.
function pitch(M) {
  const P = [];
  M.t.forEach((t, sd) => {
    const bx = M.bx ?? 0.5,
      by = M.by ?? 0.5,
      ps = t.lu.map((_, k) => pos(t, k, sd)),
      nr = ps
        .map((q, k) => [k, (q[0] - bx) ** 2 + (q[1] - by) ** 2])
        .filter((z) => z[0])
        .sort((a, b) => a[1] - b[1])
        .slice(0, 2)
        .map((z) => z[0]);
    ps.forEach((q, k) => {
      let [x, y] = q;
      if (nr.includes(k)) {
        x += (bx - x) * 0.5;
        y += (by - y) * 0.5;
      } else if (k) y += (by - y) * 0.12;
      P.push([x * 105, y * 68]);
    });
  });
  P.push([(M.bx ?? 0.5) * 105, (M.by ?? 0.5) * 68]);
  const pp = V.pp && V.pp.length == P.length ? V.pp : P,
    n = M.t[0].lu.length;
  V.nx = P;
  V.pp = P;
  return field(
    P.map((q, i) => {
      const o = pp[i],
        b = i == P.length - 1;
      return `<g class="d" id="d${i}" style="transform:translate(${o[0]}px,${o[1]}px)"><circle r="${b ? 2 : 3}" fill="${b ? (M.at == 1 ? '#e8743b' : 'var(--ac)') : i < n ? 'var(--ac)' : '#e8743b'}" stroke="${b ? '#fff' : '#000'}" stroke-opacity="${b ? 1 : 0.4}" stroke-width="${b ? 0.8 : 0.3}"/></g>`;
    }).join(''),
  );
}
// Anime les points de la vue simple.
function anim() {
  setTimeout(
    () =>
      (V.nx || []).forEach((q, i) => {
        const e = $('d' + i);
        if (e) e.style.transform = `translate(${q[0]}px,${q[1]}px)`;
      }),
    40,
  );
}
// ======================================================================
// TACTIQUE AVANCÉE (inspirée de Football Manager 26)
// ----------------------------------------------------------------------
// Ce bloc contient : les STYLES de jeu, les CONSIGNES d'équipe, les RÔLES des joueurs (avec et
// sans ballon), le schéma SANS ballon, les CRIS de touche, les conseils de l'ADJOINT et
// l'ANALYSE du match. Tout est modifiable ici : les tableaux INS, TSTY, ROLES et SHOUTS sont
// des listes de données faciles à ajuster (les effets sont de petits nombres : + = mieux).
// ======================================================================

// CONSIGNES D'ÉQUIPE. Chaque ligne : k = identifiant (enregistré dans t.ti), g = groupe
// (ep = avec ballon, tr = transitions, sp = sans ballon), l = libellé, o = options affichées,
// df = option choisie par défaut (0 = première), h = aide, e = effets selon l'option choisie.
// Effets : m = milieu, d = défense, a = attaque, c = occasions créées (en %), g = réussite des
// tirs (en points), f = fatigue, x = fautes.
const INS = [
  { k: 'dir', g: 'ep', l: 'Passing directness', o: ['Much shorter', 'Shorter', 'Balanced', 'More direct', 'Much more direct'], df: 2, h: 'Short passes: more control in midfield. Direct passes: forward faster, less possession.', e: { m: [1.2, 0.6, 0, -0.5, -1], c: [-0.03, -0.015, 0, 0.015, 0.03], a: [0, 0, 0, 0.2, 0.4] } },
  { k: 'tmp', g: 'ep', l: 'Tempo', o: ['Slower', 'Standard', 'Faster'], df: 1, h: 'A fast tempo creates more chances but tires the team more and makes shooting less accurate.', e: { c: [-0.03, 0, 0.04], f: [-0.3, 0, 0.7], g: [0.02, 0, -0.02] } },
  { k: 'wst', g: 'ep', l: 'Time wasting', o: ['Less often', 'Standard', 'More often'], df: 1, h: 'Use when leading: fewer chances, but less fatigue.', e: { c: [0, 0, -0.05], f: [0.2, 0, -0.3] } },
  { k: 'wid', g: 'ep', l: 'Attacking width', o: ['Much narrower', 'Narrower', 'Standard', 'Wider', 'Much wider'], df: 2, h: 'Wide: more space in attack but a more stretched defence. Narrow: compact team.', e: { m: [0.6, 0.3, 0, -0.2, -0.5], a: [-0.4, -0.2, 0, 0.3, 0.6], d: [0.3, 0.1, 0, -0.1, -0.3] } },
  { k: 'cre', g: 'ep', l: 'Creative freedom', o: ['More disciplined', 'Balanced', 'More expressive'], df: 1, h: 'Expressive: more chances, more risk of losing the ball.', e: { c: [-0.03, 0, 0.04], g: [0.02, 0, -0.03], m: [0.3, 0, -0.3] } },
  { k: 'bu', g: 'ep', l: 'Build-up', o: ['Play through the press', 'Mixed', 'Direct'], df: 1, h: 'Building short from the back helps midfield but exposes the defence. Direct: avoid the risk.', e: { m: [0.7, 0, -0.5], d: [-0.3, 0, 0.3], a: [0, 0, 0.2] } },
  { k: 'gk', g: 'ep', l: 'Goalkeeper distribution', o: ['Short', 'Mixed', 'Long'], df: 1, h: 'Short: clean build-up. Long: you gain ground but often lose the ball.', e: { m: [0.4, 0, -0.3], d: [-0.2, 0, 0.2] } },
  { k: 'pf', g: 'ep', l: 'Passes into feet', o: ['Standard', 'Into feet'], df: 0, h: 'Passes go to the teammate\'s feet: better retention, slower attacks.', e: { m: [0, 0.3], c: [0, -0.01] } },
  { k: 'pat', g: 'ep', l: 'Patience in the final third', o: ['Work the ball', 'Balanced', 'Less patient'], df: 1, h: 'Patient: better chances but fewer of them. Impatient: shoot earlier.', e: { c: [-0.02, 0, 0.03], g: [0.04, 0, -0.03] } },
  { k: 'shd', g: 'ep', l: 'Long shots', o: ['Reduced', 'Balanced', 'Encouraged'], df: 1, h: 'Encouraging long shots gives more shots but less accurate ones.', e: { c: [-0.02, 0, 0.03], g: [0.02, 0, -0.03] } },
  { k: 'cro', g: 'ep', l: 'Crossing style', o: ['Low crosses', 'Balanced', 'High crosses'], df: 1, h: 'Low crosses are more accurate; high ones create more chaos.', e: { g: [0.015, 0, -0.01], c: [0, 0, 0.01] } },
  { k: 'drb', g: 'ep', l: 'Dribbling', o: ['Reduced', 'Balanced', 'Encouraged'], df: 1, h: 'Encouraged: more breakthroughs in attack, a little more fatigue.', e: { a: [-0.3, 0, 0.4], c: [-0.01, 0, 0.02], f: [0, 0, 0.2] } },
  { k: 'atr', g: 'tr', l: 'Attacking transition (after winning the ball)', o: ['Counter-attack', 'Standard', 'Patient build-up'], df: 1, h: 'Counter-attack: go forward immediately. Patient: keep the ball.', e: { c: [0.03, 0, -0.01], m: [-0.4, 0, 0.3], d: [-0.2, 0, 0.1] } },
  { k: 'dtr', g: 'tr', l: 'Defensive transition (after losing the ball)', o: ['Counter-press', 'Standard', 'Regroup'], df: 1, h: 'Counter-press: press immediately to win the ball back (tiring). Regroup: get back into position.', e: { m: [0.7, 0, -0.3], d: [-0.2, 0, 0.4], f: [0.5, 0, -0.2], x: [0.1, 0, 0] } },
  { k: 'eng', g: 'sp', l: 'Line of engagement', o: ['High press', 'Mid block', 'Low block'], df: 1, h: 'Where the team starts defending: high = more balls won but more fatigue; low = solid, few balls won.', e: { m: [0.8, 0, -0.6], d: [-0.4, 0, 0.8], f: [0.6, 0, -0.3] } },
  { k: 'dl', g: 'sp', l: 'Defensive line', o: ['Lower', 'Standard', 'Higher', 'Much higher'], df: 1, h: 'Higher = compact team and strong midfield, but a defence exposed to balls in behind.', e: { d: [0.5, 0, -0.4, -0.8], m: [-0.3, 0, 0.3, 0.6] } },
  { k: 'dlb', g: 'sp', l: 'Line behaviour', o: ['Balanced', 'Compact block', 'Step up'], df: 0, h: 'Compact block: the line tightens in front of goal and hampers attacks, at the cost of less support in midfield.', e: { d: [0, 0.4, 0.2], m: [0, 0, 0.2] } },
  { k: 'tp', g: 'sp', l: 'Pressing trigger', o: ['Less often', 'Balanced', 'More often'], df: 1, h: 'The more often you press, the more balls you win but the more you tire and commit fouls.', e: { m: [-0.3, 0, 0.4], f: [-0.3, 0, 0.5], x: [-0.05, 0, 0.08] } },
  { k: 'tk', g: 'sp', l: 'Tackles', o: ['Moderate', 'Standard', 'Aggressive'], df: 1, h: 'Aggressive: stronger defence but more fouls and sin bins.', e: { d: [-0.2, 0, 0.4], x: [-0.1, 0, 0.12] } },
  { k: 'trap', g: 'sp', l: 'Pressing trap', o: ['Balanced', 'Active'], df: 0, h: 'The team coordinates its pressing to trap the ball carrier.', e: { m: [0, 0.3], f: [0, 0.2] } },
  { k: 'cx', g: 'sp', l: 'Engagement on crosses', o: ['Hold position', 'Balanced', 'Contest'], df: 1, h: 'Contest: go for the crosses, at the risk of leaving gaps and committing fouls.', e: { d: [0.1, 0, 0.1], x: [-0.03, 0, 0.05] } },
];
// Consignes les plus importantes, affichées directement dans l'onglet Tactique (les autres sont
// dans « Toutes les consignes »).
const INS_MAIN = ['dir', 'tmp', 'wid', 'atr', 'dtr', 'eng', 'dl', 'tk'];

// Valeur d'une consigne pour une équipe (sa valeur par défaut si elle n'a rien choisi).
const tiV = (t, k) => (t.ti && t.ti[k] != null ? t.ti[k] : INS.find((i) => i.k == k).df);
// Additionne les effets de toutes les consignes d'une équipe.
function tiMods(t) {
  const o = { d: 0, m: 0, a: 0, c: 0, g: 0, f: 0, x: 0 };
  for (const i of INS) {
    const v = tiV(t, i.k);
    for (const q in i.e) o[q] += i.e[q][v] || 0;
  }
  return o;
}

// STYLES DE JEU : choisir un style règle d'un coup mentalité, pressing et consignes. m = mentalité
// (0 défensive, 1 équilibrée, 2 offensive), pr = pressing (0 bas, 1 moyen, 2 haut), le reste =
// consignes à modifier (valeur = numéro de l'option).
const TSTY = [
  { n: 'Custom', d: 'Your own settings.', m: 1, pr: 1, s: {} },
  { n: 'Ball control', d: 'Keep the ball and dominate the game.', m: 1, pr: 1, s: { dir: 1, pat: 0, bu: 0 }, fx: { m: 1, c: 0.01 } },
  { n: 'Gegenpressing', d: 'Very high pressing to win the ball back quickly.', m: 2, pr: 2, s: { tmp: 2, eng: 0, dtr: 0, tp: 2, dl: 2 }, fx: { m: 1.5, a: 1, f: 0.6 } },
  { n: 'Tiki-taka', d: 'Short, patient, very technical play.', m: 1, pr: 1, s: { dir: 0, wid: 1, pat: 0, bu: 0, pf: 1 }, fx: { m: 1.5, c: 0.015 } },
  { n: 'Vertical tiki-taka', d: 'Possession but sharper passes forward.', m: 1, pr: 1, s: { dir: 1, tmp: 2, bu: 0, pf: 1 }, fx: { m: 1, a: 1, c: 0.02 } },
  { n: 'Wing play', d: 'Attack down the flanks with crosses.', m: 1, pr: 1, s: { wid: 4, cro: 2, drb: 2, dir: 3 }, fx: { a: 1, c: 0.02 } },
  { n: 'Long ball', d: 'Long balls forward.', m: 1, pr: 1, s: { dir: 4, bu: 2, gk: 2, tmp: 2, cro: 2, pat: 2 }, fx: { m: 2.5, a: 1.5, c: 0.03, g: 0.01 } },
  { n: 'Fluid counter-attack', d: 'Defend together then break quickly.', m: 1, pr: 0, s: { atr: 0, dir: 3, tmp: 2, dl: 0 }, fx: { d: 1, a: 1.5, c: 0.03 } },
  { n: 'Direct counter-attack', d: 'Solid defence and long balls forward.', m: 0, pr: 0, s: { atr: 0, dir: 4, eng: 2, dl: 0 }, fx: { d: 0.5, a: 1, c: 0.02 } },
  { n: 'Catenaccio', d: 'Very defensive, solid at the back.', m: 0, pr: 0, s: { eng: 2, dl: 0, tk: 2, wst: 2 }, fx: { d: 2.5, c: 0.01 } },
  { n: 'Park the bus', d: 'Everyone behind the ball: for extreme cases only.', m: 0, pr: 0, s: { eng: 2, dl: 0, wid: 0, wst: 2, tmp: 0, dtr: 2 }, fx: { d: 3.5, c: 0.01 } },
];
// Applique un style : remplace mentalité, pressing et consignes d'un coup.
function setSty(i) {
  const t = me(),
    st = TSTY[i];
  t.sty = i;
  if (i) {
    t.ti = {};
    Object.assign(t.ti, st.s);
    t.m = st.m;
    t.pr = st.pr;
  }
  save();
  render();
}
// Change une consigne d'équipe (le style devient « Personnalisé »).
function setIns(k, v) {
  const t = me();
  t.ti = t.ti || {};
  t.ti[k] = +v;
  t.sty = 0;
  save();
  render();
}
// Schéma sans ballon d'une équipe (son schéma avec ballon par défaut). Il est enregistré dans t.fs ;
// t.fo sert à l'usage du Fluide (nombre) : d'anciennes sauvegardes y avaient mis le schéma, on les répare.
function fsOf(t) {
  if (typeof t.fo == 'string') {
    if (FORM[t.fo]) t.fs = t.fo;
    t.fo = 1;
  }
  return t.fs && FORM[t.fs] ? t.fs : t.form;
}
// Schéma SANS ballon : l'écart avec le schéma avec ballon change la force de chaque ligne.
// Ex. 2-2-2 avec le ballon et 3-2-1 sans : plus solide derrière, moins dangereux en contre.
function spShape(t) {
  const a = FORM[t.form],
    b = FORM[fsOf(t)],
    dd = b[1] - a[1],
    mm = b[2] - a[2],
    aa = b[3] - a[3];
  return { d: dd * 1.6, m: mm * 1, a: aa * 0.6, f: (Math.abs(dd) + Math.abs(mm) + Math.abs(aa)) * 0.15 };
}
// Choisit le schéma sans ballon.
function setFo(v) {
  me().fs = v;
  save();
  render();
}

// RÔLES DES JOUEURS. Pour chaque poste (GK, DEF, MID, ATT) : ep = rôles avec le ballon, sp = rôles
// sans le ballon. Un rôle = [nom, description, effets, attributs clés]. Effets : d/m/a = points de
// défense/milieu/attaque, wt = tendance à tirer, g = réussite des tirs, f = fatigue, x = fautes.
// Attributs clés : numéros dans la liste AT (0 Vitesse, 1 Finition, 2 Dribble, 3 Passe, 4 Vision,
// 5 Tacle, 6 Physique, 7 Détermination, 8 Endurance). Ils servent à noter l'adéquation (★).
const ROLES = {
  GK: {
    ep: [
      ['Goalkeeper', 'Standard role.', {}, [4]],
      ['Ball-playing goalkeeper', 'Distributes with his feet to the midfielders.', { m: 0.6, d: -0.3 }, [3, 4]],
      ['No-nonsense goalkeeper', 'Clears long, without taking risks.', { m: -0.4, a: 0.2, d: 0.3 }, [6, 7]],
    ],
    sp: [
      ['Goalkeeper', 'Standard role.', {}, [4]],
      ['Sweeper keeper', 'Comes far off his line to cover the defence.', { d: 0.5, m: 0.2 }, [0, 4]],
      ['Line keeper', 'Stays close to his goal.', { d: 0.2, m: -0.2 }, [7]],
    ],
  },
  DEF: {
    ep: [
      ['Centre-back', 'Standard role.', {}, [5]],
      ['Ball-playing defender', 'Builds from the back.', { m: 0.7, d: -0.2 }, [3, 4]],
      ['No-nonsense defender', 'Clears without risk.', { d: 0.5, m: -0.4 }, [5, 6]],
      ['Advanced defender', 'Steps into midfield with the ball.', { m: 0.6, a: 0.3, d: -0.6 }, [3, 0]],
      ['Wing-back', 'Runs the full length of the flank.', { a: 0.6, m: 0.2, d: -0.6 }, [0, 8]],
      ['Inverted full-back', 'Moves inside to help midfield.', { m: 0.7, d: -0.3 }, [3, 4]],
      ['Playmaking wing-back', 'Creates play from the touchline.', { a: 0.5, m: 0.5, d: -0.7 }, [3, 4, 2]],
    ],
    sp: [
      ['Centre-back', 'Standard role.', {}, [5]],
      ['Stopper', 'Steps out to challenge the forward.', { d: 0.6, m: 0.3, x: 0.15 }, [5, 7]],
      ['Covering defender', 'Stays back to cover.', { d: 0.7, m: -0.2 }, [4, 0]],
      ['Pressing full-back', 'Presses high on his flank.', { m: 0.5, d: -0.3, x: 0.1, f: 0.3 }, [8, 5]],
      ['Holding full-back', 'Holds his position.', { d: 0.5, m: -0.1 }, [5]],
    ],
  },
  MID: {
    ep: [
      ['Central midfielder', 'Standard role.', {}, [3]],
      ['Defensive midfielder', 'Protects the defence.', { d: 0.5, m: 0.1, a: -0.3 }, [5, 7]],
      ['Deep-lying playmaker', 'Organises play from deep.', { m: 0.8, a: 0.2, d: -0.2 }, [3, 4]],
      ['Half-back', 'Drops between the defenders to build up.', { m: 0.5, d: 0.3, a: -0.2 }, [3, 5]],
      ['Advanced playmaker', 'Creates chances between the lines.', { a: 0.8, m: 0.3, d: -0.4 }, [4, 3]],
      ['Channel midfielder', 'Runs into the gaps.', { a: 0.5, m: 0.2 }, [0, 8]],
      ['Wide midfielder', 'Opens up play on the flank.', { a: 0.4, m: 0.3, d: -0.2 }, [2, 3]],
      ['Attacking midfielder', 'Pushes forward towards the opposing goal.', { a: 0.7, d: -0.5, wt: 1.4 }, [1, 4]],
      ['Winger', 'Beats his man and crosses.', { a: 0.6, m: 0.1, d: -0.4, wt: 1.2 }, [0, 2]],
      ['Inside forward', 'Cuts inside to shoot.', { a: 0.6, d: -0.4, wt: 1.6 }, [1, 2]],
      ['Playmaking winger', 'Creates from the touchline.', { a: 0.4, m: 0.5 }, [3, 4]],
    ],
    sp: [
      ['Central midfielder', 'Standard role.', {}, [3]],
      ['Dropping defensive midfielder', 'Drops between the defenders.', { d: 0.6, m: -0.1 }, [5, 4]],
      ['Screening defensive midfielder', 'Closes the centre in front of the defence.', { d: 0.7, m: 0.1 }, [5, 7]],
      ['Pressing midfielder', 'Presses the ball carrier.', { m: 0.7, d: -0.3, f: 0.3 }, [8, 7]],
      ['Screening midfielder', 'Protects the edge of the box.', { d: 0.5, m: 0.2 }, [4, 5]],
      ['Tracking winger', 'Drops back to defend on his flank.', { d: 0.4, m: 0.2, a: -0.2 }, [8, 0]],
    ],
  },
  ATT: {
    ep: [
      ['Centre-forward', 'Standard role.', {}, [1]],
      ['Target man', 'Pins the defence and lays the ball off with his head or feet.', { m: 0.4, a: 0.2, wt: 0.7 }, [6, 3]],
      ['Poacher', 'Lives in the box, waits for the ball.', { a: 0.3, m: -0.4, wt: 1.5, g: 0.04 }, [1, 0]],
      ['Channel forward', 'Attacks the space behind the defence.', { a: 0.5, wt: 1.2 }, [0, 1]],
      ['False nine', 'Drops into midfield to create play.', { m: 0.9, a: 0.3, wt: 0.8 }, [4, 3, 2]],
      ['Inside striker', 'Starts wide and cuts in towards goal.', { a: 0.5, m: 0.1, wt: 1.4 }, [1, 2]],
      ['Wide forward', 'Stays wide to stretch the defence.', { a: 0.4, m: 0.2 }, [0, 2]],
      ['Second striker', 'Plays behind the main striker.', { a: 0.6, m: 0.3, wt: 1.1 }, [4, 1]],
      ['Free role', 'Moves wherever he wants.', { a: 0.5, m: 0.4, d: -0.5, wt: 1.2 }, [4, 2]],
    ],
    sp: [
      ['Centre-forward', 'Standard role.', {}, [1]],
      ['Defensive forward', 'Drops back to help midfield.', { m: 0.5, d: 0.3, a: -0.3, f: 0.2 }, [8, 7]],
      ['Outlet forward', 'Stays high to launch the counter.', { a: 0.6, m: -0.4, d: -0.2 }, [0, 1]],
    ],
  },
};
// Lit le rôle choisi pour un joueur : p.re = rôle avec ballon, p.rs = rôle sans ballon, stockés
// sous la forme 'POSTE:numéro' (ex. 'ATT:4' = Faux neuf).
function rolePick(p, ph) {
  const v = p[ph];
  if (!v || typeof v != 'string') return null;
  const [g, i] = v.split(':');
  return ROLES[g] ? { g, i: +i } : null;
}
// Note d'adéquation d'un joueur à un rôle : 1 à 5 étoiles selon ses attributs clés.
function roleStars(p, R) {
  const k = R[3];
  if (!k || !k.length) return 3;
  const at = attrs(p),
    v = k.reduce((s, i) => s + at[i], 0) / k.length;
  return Math.max(1, Math.min(5, Math.round(v / 4)));
}
// Paliers de maîtrise d'un rôle (1 à 5) et jauge de Fluide qui remplace les étoiles.
const RTIER = ['Beginner', 'Apprentice', 'Experienced', 'Expert', 'Master'];
const RTCL = ['#7c86b8', '#4aa3ff', '#35d6a0', '#ffb703', '#ff5ab4'];
const roleGauge = (n) =>
  `<span class="rgj" style="--rc:${RTCL[n - 1]}" title="${RTIER[n - 1]} (${n}/5)">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}<em>${RTIER[n - 1]}</em></span>`;
// Sélecteur de rôle : la liste déroulante classique, précédée de la jauge de maîtrise du rôle choisi
// (elle se met à jour toute seule quand on change de rôle). li = indice du joueur, ph = 're' ou 'rs'.
function rolePk(li, ph, groups, compact) {
  const p = me().sq[li],
    cur = p[ph] || '',
    GN = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', ATT: 'Forward' },
    L = (g) => ROLES[g][ph == 're' ? 'ep' : 'sp'],
    pk = rolePick(p, ph),
    cr = pk ? L(pk.g)[pk.i] : null,
    gj = cr
      ? roleGauge(roleStars(p, cr))
      : `<span class="rgj" style="--rc:#7c86b8" title="No role chosen">${'<i></i>'.repeat(5)}<em>—</em></span>`,
    opts = groups
      .map((g) => {
        const o = L(g)
          .map((R, j) => (j ? `<option value="${g}:${j}" ${cur == g + ':' + j ? 'selected' : ''}>${R[0]}</option>` : ''))
          .join('');
        return groups.length > 1 ? `<optgroup label="${GN[g]}">${o}</optgroup>` : o;
      })
      .join('');
  return `<span class="rpk${compact ? ' cp' : ''}">${gj}<select title="${ph == 're' ? 'Role with the ball' : 'Role without the ball'}" onchange="setRole(${li},'${ph}',this.value)"><option value="">— Standard role —</option>${opts}</select></span>`;
}
// Effets de tous les rôles et consignes individuelles des 7 titulaires d'une équipe.
function roleFx(t) {
  const o = { d: 0, m: 0, a: 0, g: 0, f: 0, x: 0, wt: t.lu.map(() => 1) },
    s = slots(t.form);
  t.lu.forEach((li, k) => {
    const p = t.sq[li];
    if (!p) return;
    for (const ph of ['re', 'rs']) {
      const r = rolePick(p, ph);
      if (!r || r.g != s[k]) continue;
      const R = ROLES[r.g][ph == 're' ? 'ep' : 'sp'][r.i];
      if (!R) continue;
      const su = 0.6 + 0.1 * roleStars(p, R);
      for (const q in R[2]) {
        if (q == 'wt') o.wt[k] *= 1 + (R[2].wt - 1) * su;
        else o[q] += R[2][q] * su;
      }
    }
    const dp = Math.max(-2, Math.min(2, +p.dp || 0)),
      DPX = { DEF: { d: -0.25, m: 0.2, a: 0.1 }, MID: { d: -0.2, m: 0.05, a: 0.25 }, ATT: { d: -0.1, m: -0.25, a: 0.25 } }[s[k]];
    if (dp && DPX) {
      for (const q in DPX) o[q] += DPX[q] * dp;
      if (dp > 0) o.f += 0.04 * dp;
      if (s[k] == 'ATT') o.wt[k] *= 1 + 0.08 * dp;
    }
    // Décalage latéral : plus large (+1) = plus de largeur en attaque ; plus axial (−1) = plus de poids dans l'axe.
    if (p.dl && s[k] != 'GK') {
      const y1 = pos(t, k, 0)[1],
        y0 = y1 - Math.sign(p.dl) * 0.07,
        w = Math.sign(Math.abs(y1 - 0.5) - Math.abs(y0 - 0.5));
      if (w > 0) {
        o.a += s[k] == 'DEF' ? 0.05 : 0.12;
        o.m -= s[k] == 'MID' ? 0.05 : 0;
        o.d -= s[k] == 'DEF' ? 0.05 : 0;
      } else if (w < 0) {
        if (s[k] == 'ATT') {
          o.a += 0.05;
          o.wt[k] *= 1.04;
        } else if (s[k] == 'MID') o.m += 0.1;
        else o.d += 0.1;
      }
    }
    const ii = p.ii;
    if (ii) {
      if (ii.ro) {
        o.m += 0.2;
        o.a += 0.2;
        o.d -= 0.3;
      }
      if (ii.tk == 1) {
        o.d += 0.2;
        o.x += 0.06;
      }
      if (ii.tk == 2) {
        o.x -= 0.05;
        o.d -= 0.1;
      }
      if (ii.dr == 1) {
        o.a += 0.2;
        o.wt[k] *= 1.15;
      }
      if (ii.dr == 2) {
        o.a -= 0.1;
        o.wt[k] *= 0.9;
      }
    }
  });
  return o;
}
// Bonus tactiques d'une équipe (consignes + rôles + schéma sans ballon), limités à ±4 points.
// Intensité globale des effets tactiques (occasions créées).
const TAC_K = 1.5;
function tacMods(t) {
  if (!t.ti && fsOf(t) == t.form && !t.lu.some((i) => t.sq[i] && (t.sq[i].re || t.sq[i].rs || t.sq[i].ii || t.sq[i].dp || t.sq[i].dl)))
    return { d: 0, m: 0, a: 0, c: 0, g: 0, f: 0, x: 0, wt: t.lu.map(() => 1) };
  const A = tiMods(t),
    B = roleFx(t),
    C = spShape(t),
    cl = (v) => Math.max(-5, Math.min(5, v));
  const X = (t.sty && TSTY[t.sty] && TSTY[t.sty].fx) || {};
  return {
    d: cl(A.d + B.d + C.d + (X.d || 0)),
    m: cl(A.m + B.m + C.m + (X.m || 0)),
    a: cl(A.a + B.a + C.a + (X.a || 0)),
    c: (A.c + (X.c || 0)) * TAC_K,
    g: A.g + B.g + (X.g || 0),
    f: A.f + B.f + C.f + (X.f || 0),
    x: A.x + B.x,
    wt: B.wt,
  };
}
// Choisit le rôle (avec ou sans ballon) d'un joueur depuis sa fiche.
function setRole(i, ph, v) {
  const p = me().sq[i];
  if (!p) return;
  if (v) p[ph] = v;
  else delete p[ph];
  save();
  render();
}
// Hauteur individuelle d'un joueur sur le terrain : −2 (très bas) à +2 (très haut). Sans effet pour le gardien.
function setDp(i, v) {
  const p = me().sq[i];
  if (!p || p.p == 'GK') return;
  v = Math.max(-2, Math.min(2, +v || 0));
  if (v) p.dp = v;
  else delete p.dp;
  save();
  render();
}
// Décalage latéral individuel : −1 (légèrement à gauche), 0, +1 (légèrement à droite).
function setDl(i, v) {
  const p = me().sq[i];
  if (!p || p.p == 'GK') return;
  v = Math.max(-1, Math.min(1, +v || 0));
  if (v) p.dl = v;
  else delete p.dl;
  save();
  render();
}
function stepDl(i, d) {
  const p = me().sq[i];
  if (p) setDl(i, (p.dl || 0) + d);
}
function stepDp(i, d) {
  const p = me().sq[i];
  if (p) setDp(i, (p.dp || 0) + d);
}
// Change une consigne individuelle d'un joueur (tacles, dribbles, liberté de mouvement).
function setPI(i, k, v) {
  const p = me().sq[i];
  if (!p) return;
  p.ii = p.ii || {};
  p.ii[k] = +v;
  save();
  render();
}
// Section « Rôle tactique » de la fiche d'un joueur (i = place dans l'effectif).
function roleSec(p, i) {
  ensure(p);
  const t = me(),
    li = t.lu.indexOf(i),
    sl = li >= 0 ? slots(t.form)[li] : null,
    desc = (ph) => {
      const r = rolePick(p, ph);
      if (!r) return '';
      const R = ROLES[r.g][ph == 're' ? 'ep' : 'sp'][r.i];
      return `<div class="mu" style="font-size:12px">${R[1]}${sl && sl != r.g ? ' <b>(inactive: this role belongs to a different position from his current spot)</b>' : ''}</div>`;
    },
    ii = p.ii || {},
    sel = (k, arr) =>
      `<select onchange="setPI(${i},'${k}',this.value)">${arr.map((n, j) => `<option value="${j}" ${(ii[k] || 0) == j ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return `<h2>Tactical role${hp('role')}</h2><div class="ctl"><label>With the ball ${rolePk(i, 're', [p.p, ...POS.filter((g) => g != p.p)])}</label></div>${desc('re')}<div class="ctl"><label>Without the ball ${rolePk(i, 'rs', [p.p, ...POS.filter((g) => g != p.p)])}</label></div>${desc('rs')}<div class="ctl"><label>Tackles ${sel('tk', ['Normal', 'Aggressive', 'Cautious'])}</label><label>Dribbling ${sel('dr', ['Normal', 'More', 'Less'])}</label><label>Movement ${sel('ro', ['Holds position', 'Free to roam'])}</label>${!sl || sl == 'GK' ? '' : `<label>Height <select onchange="setDp(${i},this.value)">${['Very low', 'Lower', 'Base position', 'Higher', 'Very high'].map((n, j) => `<option value="${j - 2}" ${(p.dp || 0) == j - 2 ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Side <select onchange="setDl(${i},this.value)">${['Slightly left', 'Base position', 'Slightly right'].map((n, j) => `<option value="${j - 1}" ${(p.dl || 0) == j - 1 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}</div><div class="mu" style="font-size:12px">Roles take effect when the player starts in a position of the same type (e.g. “False nine” for a forward). The gauge in front of the list shows how well it suits his attributes.</div>`;
}

// CRIS DE TOUCHE : un cri toutes les 10 minutes pendant un match. [nom, explication].
const SHOUTS = [
  ['Encourage', 'Team struggling: restores heart (especially when trailing).'],
  ['Calm down', 'Reduces fouls and sin bins, but lowers attack a little.'],
  ['Focus', 'To keep the lead: stronger defence when leading.'],
  ['Fire up', 'More intensity in attack, but more fouls.'],
  ['No pressure', 'Relaxes the team: more accurate shots.'],
  ['Demand more', 'Team losing without reacting: strong attacking push.'],
  ['Praise', 'Good momentum: strengthens midfield when leading (bad effect when losing).'],
  ['Reprimand', 'Risky: wakes the team up when trailing, but can put their backs up.'],
];
// INTERRUPTEUR : false = les ajouts tactiques EN MATCH (cris de touche, conseils de l'adjoint, analyse) sont
// désactivés. Mettre false pour les couper.
const TAC_LIVE = true;
// Le joueur crie une consigne : effet pendant 10 minutes, puis 10 minutes d'attente.
function shoutDo(i) {
  const M = V.m;
  if (!TAC_LIVE || !M || M.done) return;
  const side = M.t.indexOf(me());
  if (side < 0) return;
  if (M.shl != null && M.min - M.shl < 10) return;
  M.shl = M.min;
  M.shm = { k: i, side, until: M.min + 10, r: Math.random() };
  M.lg.push(`${M.min}’ 📣 Touchline shout: ${SHOUTS[i][0]}`);
  render();
}
// Applique l'effet d'un cri aux forces d'équipe du moment (sh = forces des deux équipes).
function shoutFx(M, sh) {
  const w = M.shm;
  if (!w || M.min > w.until) return;
  const s = sh[w.side],
    lead = M.sc[w.side] - M.sc[1 - w.side];
  switch (w.k) {
    case 0:
      s.mid += lead < 0 ? 1.5 : 0.5;
      s.a += lead < 0 ? 1 : 0.3;
      break;
    case 1:
      s.a -= 0.5;
      break;
    case 2:
      s.d += lead > 0 ? 2 : 0.8;
      break;
    case 3:
      s.a += 1.5;
      s.mid += 0.8;
      break;
    case 4:
      s.mid += 0.5;
      s.pgb = (s.pgb || 0) + 0.03;
      break;
    case 5:
      s.a += lead <= 0 ? 2.2 : 0.4;
      s.mid += lead <= 0 ? 1.2 : 0.2;
      break;
    case 6:
      if (lead > 0) {
        s.mid += 1.2;
        s.d += 0.6;
      } else s.mid -= 1;
      break;
    case 7:
      if (lead < 0) s.a += w.r < 0.7 ? 3 : -2;
      else s.mid -= 1;
      break;
  }
}
// Multiplicateur de fautes appliqué à l'équipe D (consignes, rôles, cris).
function foulMul(M, D, T) {
  const m = tacMods(T);
  let v = 1 + m.x;
  const w = M.shm;
  if (w && w.side == D && M.min <= w.until) {
    if (w.k == 1) v *= 0.6;
    if (w.k == 3) v *= 1.2;
  }
  return Math.max(0.5, v);
}
// Encadré des cris de touche (affiché pendant le match).
function shoutBox(M) {
  if (!TAC_LIVE || M.done) return '';
  const side = M.t.indexOf(me());
  if (side < 0) return '';
  const wait = M.shl != null ? Math.max(0, 10 - (M.min - M.shl)) : 0;
  return `<div class="card"><b>Touchline shouts</b>${hp('cris')}<div class="mu" style="font-size:12px">${!M.min ? 'Available after kick-off.' : wait ? 'Next shout possible in ' + wait + ' min.' : 'One shout every 10 minutes.'}${M.shm && M.min <= M.shm.until ? ' Active: <b>' + SHOUTS[M.shm.k][0] + '</b>.' : ''}</div><div class="ctl" style="flex-wrap:wrap">${SHOUTS.map((s, i) => `<button class="${M.shm && M.min <= M.shm.until && M.shm.k == i ? 'p' : ''}" ${wait || !M.min ? 'disabled style="opacity:.35;filter:grayscale(1);cursor:not-allowed"' : ''} title="${s[1]}" onclick="shoutDo(${i})">${M.shm && M.min <= M.shm.until && M.shm.k == i ? '✓ ' : ''}${s[0]}</button>`).join('')}</div></div>`;
}

// CONSEILS DE L'ADJOINT : toutes les 15 minutes, un conseil selon les statistiques du match.
function advTick(M) {
  if (!TAC_LIVE) return;
  const side = M.t.indexOf(me());
  if (side < 0 || M.min < (M.advN ?? 15)) return;
  M.advN = M.min + 15;
  const t = M.t[side],
    o = 1 - side,
    st = M.st,
    P = st.poss[0] + st.poss[1] || 1,
    pp = (st.poss[side] / P) * 100,
    lead = M.sc[side] - M.sc[o],
    tired = t.lu.map((li) => t.sq[li]).filter((p) => p && p.e < 50);
  let msg = 'Nothing in particular to report: keep it up.';
  if (lead < 0 && M.min > 55) msg = 'We\'re trailing: switch to an attacking mentality or use a “Demand more” shout.';
  else if (lead > 0 && M.min > 60) msg = 'We\'re leading: lower the tempo, turn on time wasting or use a “Focus” shout.';
  else if (st.tir[o] >= st.tir[side] + 4) msg = 'The opponent is creating lots of chances: drop the defensive line or switch to a mid block.';
  else if (pp < 42) msg = 'We\'re struggling in midfield: try shorter passes or a narrower width.';
  else if (st.tir[side] <= 1 && M.min > 30) msg = 'Few chances: widen the play or encourage long shots.';
  else if (st.fau[side] >= 6) msg = 'Too many fouls: moderate tackles or a “Calm down” shout.';
  else if (tired.length) msg = tired[0].n + ' is tired: think about replacing him.';
  M.lg.push(`${M.min}’ 💬 Assistant: ${msg}`);
}

// ANALYSE DU MATCH : zones d'action (où se joue le ballon) et élan (qui domine, minute par minute).
function anaTick(M, at, shot) {
  if (!TAC_LIVE) return;
  const za = (M.za = M.za || [[0, 0, 0], [0, 0, 0]]),
    x = M.bx ?? 0.5,
    z = at == 0 ? (x > 0.66 ? 2 : x > 0.34 ? 1 : 0) : x < 0.34 ? 2 : x < 0.66 ? 1 : 0;
  za[at][z]++;
  (M.mm = M.mm || []).push([at, shot ? 1.5 : 0.3]);
}
// Encadré « Analyse » : zones d'action et courbe d'élan.
function anaBox(M) {
  const za = M.za;
  if (!TAC_LIVE || !za) return '';
  const s = (i) => za[i][0] + za[i][1] + za[i][2] || 1,
    z = (i, k) => Math.round((za[i][k] / s(i)) * 100),
    row = (l, k) =>
      `<div style="display:flex;align-items:center;gap:6px;font-size:12px"><b style="width:32px;text-align:right">${z(0, k)}%</b><span class="mu" style="flex:1;text-align:center">${l}</span><b style="width:32px">${z(1, k)}%</b></div>`,
    mm = M.mm || [],
    n = Math.ceil(mm.length / 5) || 1;
  let b = [];
  for (let i = 0; i < n; i++) b.push(mm.slice(i * 5, i * 5 + 5).reduce((a, [at, v]) => a + (at == 0 ? v : -v), 0));
  const mx = Math.max(1, ...b.map(Math.abs)),
    w = Math.min(14, 300 / Math.max(n, 18)),
    bars = b.map((v, i) => `<rect x="${i * w}" y="${v > 0 ? 30 - (v / mx) * 28 : 30}" width="${w - 1}" height="${(Math.abs(v) / mx) * 28}" fill="${v > 0 ? 'var(--ac)' : '#e8743b'}"/>`).join('');
  return `<div class="card anab" style="margin-top:8px"><b>Analysis</b>${hp('ana')}<div class="mu" style="font-size:12px;margin-top:4px">Action zones (where the ball is played)</div>${row('Defensive zone', 0)}${row('Midfielder', 1)}${row('Attacking zone', 2)}<div class="mu" style="font-size:12px;margin-top:6px">Momentum: ${M.t[0].name} (haut) / ${M.t[1].name} (low)</div><svg viewBox="0 0 300 60" preserveAspectRatio="none" style="display:block;width:100%;height:60px"><line x1="0" x2="${n * w}" y1="30" y2="30" stroke="#8886"/>${bars}</svg></div>`;
}




// ======================================================================
// ONGLET TACTIQUE (présentation « terrain en perspective + panneau d'instructions »)
// À gauche : terrain en perspective où les réglages se voient (flèches, teintes, lignes), puis
// la grille des formations. À droite : onglets Équipe / Instructions / Rôles.
// Les réglages eux-mêmes sont ceux de INS, TSTY et ROLES ci-dessus (rien n'est changé au jeu).
// ======================================================================
const TVW = (r) => 0.66 + 0.34 * r;
const TVP = (u, r) => [50 + (u - 0.5) * 96 * TVW(r), 6 + r * 106];
const tvPt = (u, r) => TVP(u, r).map((n) => n.toFixed(1)).join(',');
const tvPoly = (a, at) => `<polygon points="${a.map(([u, r]) => tvPt(u, r)).join(' ')}" ${at}/>`;
const tvLn = (a, at) => `<polyline points="${a.map(([u, r]) => tvPt(u, r)).join(' ')}" fill="none" ${at}/>`;
// Flèche pleine (coordonnées de l'écran) : de (x1,y1) vers (x2,y2), épaisseur w.
function tvArr(x1, y1, x2, y2, w, c, o) {
  const dx = x2 - x1,
    dy = y2 - y1,
    L = Math.hypot(dx, dy) || 1,
    ux = dx / L,
    uy = dy / L,
    nx = -uy,
    ny = ux,
    hl = Math.min(L * 0.5, w * 2.2),
    hw = w * 2,
    bx = x2 - ux * hl,
    by = y2 - uy * hl,
    p = [
      [x1 + (nx * w) / 2, y1 + (ny * w) / 2],
      [bx + (nx * w) / 2, by + (ny * w) / 2],
      [bx + (nx * hw) / 2, by + (ny * hw) / 2],
      [x2, y2],
      [bx - (nx * hw) / 2, by - (ny * hw) / 2],
      [bx - (nx * w) / 2, by - (ny * w) / 2],
      [x1 - (nx * w) / 2, y1 - (ny * w) / 2],
    ];
  return `<polygon points="${p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="${c}" opacity="${o || 0.85}"/>`;
}
// Terrain en perspective (SVG) + calques qui illustrent l'onglet d'instructions ouvert.
function tvSvg(t, mode) {
  let s = '';
  for (let i = 0; i < 10; i++)
    s += tvPoly(
      [[0, i / 10], [1, i / 10], [1, (i + 1) / 10], [0, (i + 1) / 10]],
      `fill="${i % 2 ? '#3a9b44' : '#2f8a3a'}"`,
    );
  const ln = 'stroke="rgba(255,255,255,.75)" stroke-width=".55" stroke-linejoin="round"';
  s += tvLn([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], ln);
  s += tvLn([[0, 0.5], [1, 0.5]], ln);
  const circ = [];
  for (let a = 0; a <= 36; a++) circ.push([0.5 + 0.13 * Math.cos((a / 36) * 6.2832), 0.5 + 0.085 * Math.sin((a / 36) * 6.2832)]);
  s += tvLn(circ, ln);
  s += tvLn([[0.22, 0], [0.22, 0.16], [0.78, 0.16], [0.78, 0]], ln);
  s += tvLn([[0.22, 1], [0.22, 0.84], [0.78, 0.84], [0.78, 1]], ln);
  s += tvLn([[0.38, 0], [0.38, 0.06], [0.62, 0.06], [0.62, 0]], ln);
  s += tvLn([[0.38, 1], [0.38, 0.94], [0.62, 0.94], [0.62, 1]], ln);
  let o = '';
  const txt = (x, y, v) =>
    `<text x="${x}" y="${y}" font-size="3" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.65)" stroke-width=".7" paint-order="stroke">${v}</text>`;
  if (mode == 'gen') {
    const m = t.m ?? 1,
      r0 = [0.34, 0.18, 0.02][m] ?? 0.18;
    o += tvPoly([[0, r0], [1, r0], [1, 1], [0, 1]], `fill="${['rgba(255,80,110,.32)', 'rgba(255,255,255,.10)', 'rgba(110,255,150,.24)'][m] || 'rgba(255,255,255,.1)'}"`);
    o += tvPoly([[0.5, 0.97], [0.06, r0 + 0.02], [0.94, r0 + 0.02]], 'fill="rgba(255,255,255,.14)"');
    const tp = tiV(t, 'tmp') - 1;
    if (tp) {
      // Tempo : flèche centrale plus longue et plus épaisse quand le jeu est rapide, plus courte et fine quand il est lent.
      const c = TVP(0.5, 0.8),
        e = TVP(0.5, tp > 0 ? 0.3 : 0.62);
      o += tvArr(c[0], c[1], e[0], e[1], tp > 0 ? 5 : 2.4, '#ffffff', 0.55);
    }
    const d = tiV(t, 'wid') - 2;
    if (d) {
      const Lg = 5 + Math.abs(d) * 5;
      for (const r of [0.14, 0.62]) {
        const y = TVP(0, r)[1],
          xl = TVP(0.01, r)[0],
          xr = TVP(0.99, r)[0];
        if (d > 0) {
          o += tvArr(xl + Lg, y, xl - 1, y, 3.4, '#2f6bff', 0.9) + tvArr(xr - Lg, y, xr + 1, y, 3.4, '#2f6bff', 0.9);
        } else {
          o += tvArr(xl - 1, y, xl + Lg, y, 3.4, '#2f6bff', 0.9) + tvArr(xr + 1, y, xr - Lg, y, 3.4, '#2f6bff', 0.9);
        }
      }
    }
  } else if (mode == 'att') {
    const dr = tiV(t, 'dir'),
      top = [0.62, 0.5, 0.38, 0.24, 0.07][dr];
    const a = TVP(0.5, 0.84),
      b = TVP(0.5, top);
    o += tvArr(a[0], a[1], b[0], b[1], 5.5, '#e6f21a', 0.8);
    if (tiV(t, 'wid') >= 3 || tiV(t, 'cro') == 2)
      for (const u of [0.1, 0.9]) {
        const c = TVP(u, 0.6),
          e = TVP(u, 0.1);
        o += tvArr(c[0], c[1], e[0], e[1], 3.6, '#ff8a2b', 0.85);
      }
    if (tiV(t, 'drb') == 2)
      for (const u of [0.3, 0.7]) {
        const c = TVP(u, 0.5),
          e = TVP(u + (u < 0.5 ? 0.06 : -0.06), 0.2);
        o += tvArr(c[0], c[1], e[0], e[1], 2.4, '#ff4b3a', 0.85);
      }
    if (tiV(t, 'atr') == 0) {
      const c = TVP(0.5, 0.72),
        e = TVP(0.5, 0.52);
      o += tvArr(c[0], c[1], e[0], e[1], 3, '#ffffff', 0.6);
    }
  } else if (mode == 'def') {
    o += tvPoly([[0, 0], [1, 0], [1, 1], [0, 1]], 'fill="rgba(255,140,30,.5)"');
    const dl = [0.8, 0.64, 0.48, 0.34][tiV(t, 'dl')] ?? 0.64,
      // Le pressing (Bas/Moyen/Haut) déplace aussi la ligne d'engagement ; elle reste toujours devant la ligne défensive.
      en = Math.max(0.08, Math.min(dl - 0.1, ([0.3, 0.52, 0.74][tiV(t, 'eng')] ?? 0.52) - ((t.pr ?? 1) - 1) * 0.1));
    o += tvLn([[0, en], [1, en]], 'stroke="#fff" stroke-width=".7" stroke-dasharray="2 1.4"');
    o += tvLn([[0, dl], [1, dl]], 'stroke="#ff3b2a" stroke-width="1"');
    const pa = TVP(0.03, en),
      pb = TVP(0.03, dl);
    o += txt(pa[0], pa[1] - 1.2, 'Start of pressing') + txt(pb[0], pb[1] - 1.2, 'Defensive line');
  }
  return `<svg class="tvs" viewBox="0 0 100 118" preserveAspectRatio="none">${s}<g class="tvo">${o}</g></svg>`;
}
// Petite icône de formation (points).
function tvDots(f) {
  const F = FORM[f];
  let d = '';
  for (let ty = 0; ty < 4; ty++) {
    const n = F[ty];
    for (let i = 0; i < n; i++) d += `<circle cx="${(((i + 1) / (n + 1)) * 40).toFixed(1)}" cy="${(27 - ty * 7.5).toFixed(1)}" r="1.9"/>`;
  }
  return `<svg viewBox="0 0 40 30" width="38" height="28" fill="currentColor">${d}</svg>`;
}
// Change de formation en plein match : les 7 joueurs sur le terrain restent les mêmes (aucun remplacement gratuit),
// ils sont simplement replacés au mieux selon leur poste dans la nouvelle formation.
function tvFormLive(f) {
  const t = me();
  if (!FORM[f] || f == t.form || !V.m || V.m.done) return;
  const cur = t.lu.slice(),
    sl = slots(f),
    left = cur.slice(1),
    out = [cur[0]];
  for (let k = 1; k < sl.length; k++) {
    let j = left.findIndex((i) => t.sq[i].p == sl[k]);
    if (j < 0) j = 0;
    out.push(left.splice(j, 1)[0]);
  }
  t.form = f;
  t.lu = out;
  try {
    capSync(t);
  } catch (e) {}
  const h = swH();
  h.u.length = 0;
  h.r.length = 0;
  V.sel = null;
  save();
  render();
}
function tvForm(f) {
  const t = me();
  t.form = f;
  autoLU(t);
  save();
  render();
}
const tvRow = (l, tip, ctl) => `<div class="tvrow" title="${tip || ''}"><span>${l}</span>${ctl}</div>`;
const tvSel = (arr, v, fn) => `<select onchange="${fn}">${arr.map((n, j) => `<option value="${j}" ${v == j ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
// ICÔNES DES STRATÉGIES ET DES CONSIGNES (pictogrammes dessinés pour le jeu, aux couleurs des Fluides).
const SVG0 = (b, c, sz) => `<svg class="stic" viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const STIC = [
  '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)"/>',
  '<path d="M12 12a1.6 1.6 0 0 1 3.2 0 4 4 0 0 1-8 0 6.6 6.6 0 0 1 13.2 0 9.2 9.2 0 0 1-3.2 7"/>',
  '<path d="M12 5l7 13H5z"/><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="19" cy="18" r="1.8" fill="currentColor"/><circle cx="5" cy="18" r="1.8" fill="currentColor"/>',
  '<circle cx="6.5" cy="19" r="1.8"/><circle cx="13" cy="12.5" r="1.8"/><path d="M8 17.5l3.5-3.5M14.5 11L19 5.5m0 0h-4.5m4.5 0V10"/>',
  '<path d="M3 15c4-1 6-5 8-11 1 4 3 7 10 9-5 0-7 2-9 7-1-3-4-5-9-5z"/>',
  '<path d="M4 20L19 5m0 0h-7m7 0v7"/><path d="M4 13l7 7" opacity=".45"/>',
  '<path d="M2 16c3-6 5 6 8 0s5 6 8 0"/><path d="M16 6h5v5"/>',
  '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
  '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M3 12.5h18M8 7v11M16 7v11"/>',
];
// Couleur de chaque stratégie (même ordre que TSTY).
const STCL = ['#9aa3c7', '#4aa3ff', '#ff5a5f', '#35d6a0', '#2fd0c5', '#ffb703', '#ff8a2b', '#b78bff', '#e6f21a', '#5b8cff', '#8b93b8'];
const stIc = (i, sz = 30, c) => SVG0(STIC[i] || STIC[0], c || STCL[i] || '#9aa3c7', sz);
// Icônes des consignes (clé → tracé).
const INSIC = {
  dir: '<path d="M12 20V5m0 0l-5 5m5-5l5 5"/>', tmp: '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/>', wst: '<path d="M6 3h12M6 21h12M7 3c0 6 5 6 5 9s-5 3-5 9M17 3c0 6-5 6-5 9s5 3 5 9"/>',
  wid: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>', cre: '<path d="M12 3l2.4 6.2L21 10l-5 4.3L17.5 21 12 17.6 6.5 21 8 14.3 3 10l6.6-.8z"/>', bu: '<path d="M5 20c0-8 4-8 7-12m0 0l-4 0m4 0l0 4M19 20c0-6-3-8-7-12"/>',
  gk: '<path d="M7 21v-8a2 2 0 0 1 4 0v-3a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v5a5 5 0 0 1-5 5H9a2 2 0 0 1-2-2z"/>', pf: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', pat: '<path d="M4 12c0-5 8-5 8 0s8 5 8 0"/>',
  shd: '<circle cx="5" cy="19" r="2"/><path d="M7 17L20 4m0 0h-5m5 0v5"/>', cro: '<path d="M4 20c0-9 6-14 16-14m0 0l-4-3m4 3l-3 4"/>', drb: '<path d="M4 18c5 0 3-12 8-12s3 12 8 12"/>',
  atr: '<path d="M3 17l7-7 4 4 7-8m0 0h-5m5 0v5"/>', dtr: '<path d="M21 7l-7 7-4-4-7 8m0 0h5m-5 0v-5"/>', eng: '<path d="M3 8h18"/><path d="M3 15h18" stroke-dasharray="3 3"/><path d="M12 11v2"/>',
  dl: '<path d="M3 17h18"/><path d="M8 17l4-9 4 9"/>', dlb: '<path d="M4 8h16M4 16h16M9 11l3 -2 3 2"/>', tp: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', tk: '<path d="M5 19l14-14M5 5l5 5M14 14l5 5"/>',
  trap: '<path d="M4 20L12 4l8 16zM9 15h6"/>', cx: '<path d="M12 21V8m0 0l-4 4m4-4l4 4M5 5h14"/>',
};
const insIc = (k) => SVG0(INSIC[k] || '<circle cx="12" cy="12" r="4"/>', 'currentColor', 20);
const tvIns = (t, k) => {
  const i = INS.find((x) => x.k == k);
  const v = tiV(t, k),
    n = i.o.length;
  // Curseur visuel : une pastille par option, la valeur choisie est éclairée ; le texte dessous donne son nom.
  const pips = `<div class="tvpips" role="radiogroup" aria-label="${i.l}">${i.o.map((o, j) => `<button type="button" role="radio" aria-checked="${v == j}" class="${v == j ? 'on' : ''}${j < v ? ' pre' : ''}" title="${o}" style="height:${10 + (n > 1 ? (j * 10) / (n - 1) : 0)}px" onclick="setIns('${k}',${j})"></button>`).join('')}</div>`;
  return `<div class="tvrow tvins" title="${i.h || ''}"><span class="tvil">${insIc(k)}<span><b>${i.l}</b><small>${i.o[v]}</small></span></span>${pips}</div>`;
};
function tvSub(k) {
  V.ts = k;
  render();
}
function tvTab(k) {
  V.tt = k;
  render();
}
// Onglet « Adversaire » de la tactique de match : formation de l'équipe adverse et fiche de chacun de ses joueurs.
function opView(M) {
  const o = M.t[0] === me() ? M.t[1] : M.t[0],
    oi = S.teams.indexOf(o),
    sl = slots(o.form),
    col = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' },
    row = (g) =>
      o.lu
        .map((li, k) => [li, k])
        .filter(([, k]) => sl[k] == g)
        .map(([li]) => {
          const p = o.sq[li],
            out = M.rd && M.rd[(M.t.indexOf(o) + '_' + o.lu.indexOf(li))] > M.min;
          return `<button class="opc${out ? ' out' : ''}" style="border-top:3px solid ${col[g]}" ${oi >= 0 ? `onclick="prof('lt','L${oi}|${p.n.replace(/'/g, "\\'")}')"` : ''} title="View the profile of ${p.n}"><b>${p.o}</b><span>${p.n.split(' ').map((x, i, a) => (i < a.length - 1 ? x[0] + '.' : x)).join(' ')}</span></button>`;
        })
        .join('');
  return `<div class="tvh"><b>${o.em || ''} ${o.name}</b><span class="mu">Formation <b>${o.form}</b> · Team rating <b>${nf1(teamNote(o))}</b></span></div><div class="opf">${['ATT', 'MID', 'DEF', 'GK'].map((g) => `<div class="opr">${row(g)}</div>`).join('')}</div><div class="mu" style="font-size:12px;margin-top:6px">Tap a player to open his profile.</div>`;
}
function tacView() {
  const t = me(),
    s = slots(t.form);
  V.tt = V.tt || 'eq';
  V.ts = V.ts || 'str';
  t.ln = t.ln || { d: 1, m: 1, a: 1 };
  const M = false,
    lv = V.tab == 'match' && !!V.m && !V.m.done,
    mode = V.tt == 'in' ? V.ts : '',
    sel = V.sel;
  // ----- Terrain -----
  const bad = t.lu
    .map((li, k) => {
      const p = t.sq[li],
        q = pos(t, k, 0),
        d = ((q[0] - 0.05) / 0.63) * 0.8 + 0.1,
        r = 1 - d,
        [x, y] = TVP(q[1], r),
        mxl = Math.max(...FORM[t.form]),
        w = mxl >= 5 ? Math.min(12.5 + 3 * r, (88 / mxl) * TVW(r)) : 12.5 + 3 * r,
        col = p.p == 'GK' ? '#e0a526' : p.p == 'DEF' ? '#3b8fe8' : p.p == 'MID' ? '#2fb36b' : '#e5484d';
      return `<div class="tpc ${clsOf(li)}${p.p != s[k] ? 'bad' : ''}" data-i="${li}" draggable="true" onclick="pick(${li})" style="left:${x.toFixed(1)}%;top:${((y / 118) * 100).toFixed(1)}%;width:${w.toFixed(1)}%;border-top:3px solid ${col}${phBg(p)}">${capB(p)}<b class="o">${p.o}</b><span class="ps" style="color:${col}">${p.p}</span><span class="pn">${p.n
        .split(' ')
        .map((x, i, a) => (i < a.length - 1 ? x[0] + '.' : x))
        .join(' ')}</span>${pcx(p, k, 1, false)}<span class="pci" role="button" aria-label="View profile" title="View the player's profile" onclick="event.stopPropagation();prof('sq',${li})" ondragstart="event.preventDefault()">i</span>${sel === li && p.p != 'GK' ? `<span class="tdp u${(p.dp || 0) >= 2 ? ' off' : ''}" role="button" aria-label="Move higher" title="Move higher" onclick="event.stopPropagation();stepDp(${li},1)" ondragstart="event.preventDefault()"></span><span class="tdp d${(p.dp || 0) <= -2 ? ' off' : ''}" role="button" aria-label="Move lower" title="Move lower" onclick="event.stopPropagation();stepDp(${li},-1)" ondragstart="event.preventDefault()"></span><span class="tdp l${(p.dl || 0) <= -1 ? ' off' : ''}" role="button" aria-label="Shift slightly left" title="Shift slightly left" onclick="event.stopPropagation();stepDl(${li},-1)" ondragstart="event.preventDefault()"></span><span class="tdp r${(p.dl || 0) >= 1 ? ' off' : ''}" role="button" aria-label="Shift slightly right" title="Shift slightly right" onclick="event.stopPropagation();stepDl(${li},1)" ondragstart="event.preventDefault()"></span>` : ''}${p.dp ? `<span class="tdq ${p.dp > 0 ? 'u' : 'd'}"></span>` : ''}${p.dl ? `<span class="tdq ${p.dl > 0 ? 'r' : 'l'}"></span>` : ''}</div>`;
    })
    .join('');
  const cu = canUndo(),
    cr = canRedo();
  const left = `<div class="card tvc"><div class="tvh"><b>Pitch</b>${hp('tvf')}<span class="mu">Team rating</span> <b>${nf1(teamNote(t))}</b></div><div class="tvp" data-z="st" onclick="if(!event.target.closest('.tpc')&&V.sel!=null){V.sel=null;V.lc=null;render()}">${tvSvg(t, mode)}${bad}<div class="tvi"><span>Formation</span><b>${t.form}</b></div></div>${lv ? '' : `<div class="tvg">${Object.keys(FORM).map((f) => `<button class="tvf${f == t.form ? ' on' : ''}" onclick="tvForm('${f}')" title="Formation ${f}">${tvDots(f)}<span>${f}</span></button>`).join('')}</div>`}<div class="ctl tvb">${lv ? '' : `<button onclick="autoLU(me());capSync(me());save();render()">Auto line-up</button>`}<button onclick="undoSw()" ${cu ? '' : 'disabled'}>Undo</button><button onclick="redoSw()" ${cr ? '' : 'disabled'}>Redo</button>${lv ? '' : `<button onclick="V.tab='club';V.eq='plan';render()" title="Save or load complete line-ups">Presets</button>`}</div><div class="mu" style="font-size:12px;margin-top:6px">Tap or drag two players to swap them. Red background = out of position. The pitch illustrates the open instructions tab.</div></div>`;
  // ----- Panneau de droite -----
  const tabs = (a, cur, fn, cls) => `<div class="${cls}">${a.map(([k, l]) => `<button class="${cur == k ? 'on' : ''}" onclick="${fn}('${k}')">${l}</button>`).join('')}</div>`;
  let body = '';
  if (V.tt == 'eq') {
    const bn = benchOf(t),
      sw = V.swp || [],
      sg = V.sug || [],
      c2 = (i) => (V.sel === i ? 'sel ' : '') + (sw.includes(i) ? 'swp ' : '') + (sg.includes(i) ? 'sug ' : '');
    body = `<div class="tvh"><b>Substitutes</b>${hp('tve')}${vwBtn()}</div>${V.swm ? `<div class="swm" id="swm">${V.swm}</div>` : ''}${fbar()}<div class="pg${V.vw == 'l' ? ' l' : ''}" id="zbn" data-z="bn" style="min-height:60px">${fl(bn.map((i) => [t.sq[i], i]))
      .map(([p, i]) => dgi(pc(p, c2(i), `pick(${i})`, pcx(p, -1, 0, false)), i))
      .join('')}</div><div class="mu" style="font-size:12px">Drag a substitute onto a player on the pitch (or tap both) to swap them.</div>${rvCard()}`;
  } else if (V.tt == 'fm' && lv) {
    body = `<div class="tvh"><b>Formation</b></div><div class="tvg">${Object.keys(FORM).map((f) => `<button class="tvf${f == t.form ? ' on' : ''}" onclick="tvFormLive('${f}')" title="Formation ${f}">${tvDots(f)}<span>${f}</span></button>`).join('')}</div><div class="mu" style="font-size:12px;margin-top:8px">The 7 players on the pitch don't change: they are repositioned according to their position, without using a substitution.</div>`;
  } else if (V.tt == 'op' && lv) {
    body = opView(V.m);
  } else if (V.tt == 'ro') {
    body = `<div class="tvh"><b>Player roles</b>${hp('tvr')}</div><div class="mu" style="font-size:12px;margin-bottom:6px">Left column: role with the ball. Right column: role without the ball.</div>${t.lu
      .map((li, k) => {
        const p = t.sq[li],
          g = s[k],
          col = g == 'GK' ? '#e0a526' : g == 'DEF' ? '#3b8fe8' : g == 'MID' ? '#2fb36b' : '#e5484d',
          j = p.re ? +String(p.re).split(':')[1] || 0 : 0,
          R = ROLES[g].ep[j] || ROLES[g].ep[0];
        return `<div class="tvro" style="border-left:4px solid ${col}"><div><b style="color:${col}">${g}</b> <b>${p.n}</b><div class="mu" style="font-size:12px">${R[1]}</div></div><div class="tvrs">${roleRow(li, g)}</div></div>`;
      })
      .join('')}`;
  } else {
    const st = V.ts,
      L = t.ln,
      ln = (k, l, o) => tvRow(l, '', tvSel(o, L[k], `me().ln.${k}=+this.value;save();render()`));
    let r = '';
    if (st == 'str')
      r = `<div class="tvh"><b>Strategy</b>${hp('sty')}</div><div class="tvsg">${TSTY.map(
        (x, i) =>
          `<button class="tvsc${(t.sty || 0) == i ? ' on' : ''}" onclick="setSty(${i})" style="--sc:${STCL[i]}"><span class="tvsi">${stIc(i, 34)}</span><b>${x.n}</b><span>${x.d}</span><i><u style="width:${[22, 55, 88][x.m]}%"></u></i><em><span>Defence</span><span>Attack</span></em></button>`,
      ).join('')}</div>`;
    else if (st == 'sch') {
      const fo = fsOf(t),
        sp = spShape(t),
        cp = t.sq.findIndex((p) => isCap(p, t));
      r = `<div class="tvh"><b>Shapes and captain</b>${hp('tvq')}</div>${tvRow('Shape with the ball', '', `<b>${t.form}</b>`)}${tvRow('Shape without the ball', 'The shape the team takes when defending.', `<select onchange="setFo(this.value)">${Object.keys(FORM).map((f) => `<option ${f == fo ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}<div class="mu" style="font-size:12px;padding:4px 12px">${fo != t.form ? (sp.d > 0 ? 'Reinforced defence' : sp.d < 0 ? 'Lighter defence' : 'Unchanged defence') + (sp.f ? ', tiring to drop back.' : '.') : 'Same shape with and without the ball.'}</div>${tvRow('Captain', 'He wears the armband and gives the team a small bonus.', `<select onchange="setCap(+this.value)">${t.sq.map((p, i) => `<option value="${i}" ${i == cp ? 'selected' : ''}>${p.n}</option>`).join('')}</select>`)}`;
    } else if (st == 'gen')
      r = `<div class="tvh"><b>General</b>${hp('tvg')}</div>${tvIns(t, 'wid')}${tvRow('Mentality', 'Defensive, balanced or attacking.', tvSel(MENT, t.m ?? 1, 'me().m=+this.value;me().sty=0;save();render()'))}${tvIns(t, 'tmp')}${tvIns(t, 'cre')}${tvIns(t, 'wst')}`;
    else if (st == 'att')
      r = `<div class="tvh"><b>Attack</b>${hp('tva')}</div>${['dir', 'bu', 'gk', 'pf', 'pat', 'shd', 'cro', 'drb', 'atr'].map((k) => tvIns(t, k)).join('')}${ln('m', 'Midfield instruction', ['Short passes', 'Mixed', 'Direct play'])}${ln('a', 'Attack instruction', ['Long shots', 'Balanced', 'In behind'])}`;
    else
      r = `<div class="tvh"><b>Defence</b>${hp('tvd')}</div>${tvRow('Pressing', 'Pressing intensity: higher = more midfield but more fatigue.', tvSel(['Low', 'Medium', 'High'], t.pr ?? 1, 'me().pr=+this.value;me().sty=0;save();render()'))}${['eng', 'dl', 'dlb', 'tp', 'tk', 'trap', 'cx', 'dtr'].map((k) => tvIns(t, k)).join('')}${ln('d', 'Defence instruction', ['Low line', 'Balanced', 'High line'])}`;
    body = tabs([['str', 'Strategy'], ['sch', 'Shapes'], ['gen', 'General'], ['att', 'Attack'], ['def', 'Defence']], st, 'tvSub', 'tvt2') + r;
  }
  const right = `<div class="card tvr">${tabs(lv ? [['fm', 'Formation'], ['eq', 'Squad'], ['in', 'Instructions'], ['ro', 'Roles'], ['op', 'Opponent']] : [['eq', 'Squad'], ['in', 'Instructions'], ['ro', 'Roles']], V.tt, 'tvTab', lv ? 'tvt tv5' : 'tvt')}<div class="tvbd">${body}</div></div>`;
  return `<div class="tcv">${left}${right}</div>`;
}


// Polices de caractères par équipe (nom d'équipe stylisé).
const TFN = {
    'Snow Kids': ['Fredoka', 1],
    Akillian: ['Fredoka', 1],
    Shadows: ['Creepster', 1.1],
    Ombra: ['Creepster', 1.1],
    'Team Paradisia': ['Orbitron', 0.85],
    Paradisia: ['Orbitron', 0.85],
    Lightnings: ['Russo One', 1],
    Xzion: ['Russo One', 1],
    Wambas: ['Luckiest Guy', 0.95],
    'Wamba Prime': ['Luckiest Guy', 0.95],
    Rykers: ['Staatliches', 1.15],
    Unadar: ['Staatliches', 1.15],
    Xenons: ['Audiowide', 0.85],
    'Xenon Archipelago': ['Audiowide', 0.85],
    'Tigres Rouges': ['Permanent Marker', 1],
    Pirates: ['Pirata One', 1.2],
    Elektras: ['Share Tech Mono', 0.95],
    Hektonïa: ['Share Tech Mono', 0.95],
    Cyclopes: ['Bangers', 1.1],
    Cyclopia: ['Bangers', 1.1],
    Technodroids: ['Michroma', 0.72],
    Technoïd: ['Michroma', 0.72],
    'Comet': ['Righteous', 1],
    Vega: ['Righteous', 1],
    Echoes: ['Righteous', 1],
    Nocturnes: ['Creepster', 1.1],
    Cumulus: ['Audiowide', 0.85],
    Magmas: ['Staatliches', 1.15],
    Lyrrhia: ['Righteous', 1],
    Quasars: ['Audiowide', 0.85],
    Hélion: ['Audiowide', 0.85],
    Titans: ['Staatliches', 1.15],
    Kéthros: ['Staatliches', 1.15],
    Mirage: ['Permanent Marker', 1],
    Sahélis: ['Permanent Marker', 1],
    'Vortex': ['Fascinate', 0.85],
    Kaldor: ['Fascinate', 0.85],
    Ysolde: ['Pacifico', 0.9],
  },
  TFL = ['Fredoka', 'Righteous', 'Bangers', 'Staatliches', 'Russo One', 'Audiowide'];
// Renvoie la police d'une équipe.
function tfont(n) {
  const f = TFN[n] || [TFL[[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % TFL.length], 1];
  return `font-family:'${f[0]}','Bagel Fat One',sans-serif;font-size:${Math.round(19 * f[1])}px;font-weight:400`;
}
// RECETTE DE BILLETTERIE d'un match (selon confiance, prix du billet, stade).
const gate = () => {
  const f = Math.max(0.02, Math.min(1, 0.35 + S.conf / 150 - (S.tk - 10) * 0.035 - (Math.min(S.st, 5) - 1) * 0.04));
  // Statues du Hall of Fame : billetterie +3 % chacune (js/club.js).
  return Math.round(((stCap() * f * S.tk) / 100) * DVM[S.ctx == 'C' ? 3 : dvOf(me())] * (typeof hofGate == 'function' ? hofGate() : 1));
};
// Agrandit le stade (1 000 × niveau + 500 k).
function upS() {
  const c = stCost();
  if (S.st < STMAX && S.cash >= c) {
    tx('Stadium', -c);
    S.st++;
    mail('Stadium expanded', 'Your stadium moves up to level ' + S.st + ' : ' + stCap().toLocaleString('en-GB') + ' seats.');
    save();
    render();
  }
}
// Remplace automatiquement un titulaire blessé ou suspendu.
function fixLU(t) {
  const s = slots(t.form);
  let n = 0;
  t.lu.forEach((li, k) => {
    if (!t.sq[li].inj && !t.sq[li].sus) return;
    let b = -1,
      bs = -1;
    t.sq.forEach((x, i) => {
      if (!t.lu.includes(i) && !x.inj && !x.sus) {
        const v = x.o * (x.p == s[k] ? 1 : 0.75);
        if (v > bs) {
          bs = v;
          b = i;
        }
      }
    });
    if (b >= 0) {
      t.lu[k] = b;
      n++;
    }
  });
  if (n)
    mail(
      'Automatic substitutions',
      n + ' injured or suspended player(s) have been replaced in your line-up.',
    );
}
// TEXTES DES BULLES D'AIDE « ? » : clé → texte. Pour modifier une aide, changer le texte ici. Les
// clés sont reliées aux écrans par le tableau HP ci-dessous.
const HELP = {
  mkr: 'Draws a new list of available players. Maximum 2 refreshes between two matches: the first costs 50 k, the second 100 k.',
  cap: 'The captain wears the armband. He gives the whole team a small bonus (the more experienced he is, the more he counts) and helps in tight matches late on. If he is injured, suspended or on the bench, the team loses a little cohesion. A new captain takes a few matches to settle in and the old one takes it badly. By default, it is the most experienced and highest-rated player.',
  kit: 'Choose the pattern and colours of your club\'s kit. It is shown on your players\' profiles with their number and name, and your colours are used on the pitch.',
  m_new: 'Starts a new game: choice of club, difficulty and events.',
  m_cont: 'Resumes your current career where you left it. The card shows artwork of your club, the matchday and the mails to handle.',
  m_load: 'Loads one of your 5 saves or the autosave.',
  m_ed: 'Create your own teams, players and Fluxes (mods).',
  m_tuto: 'The game\'s full tutorial, section by section, with help on mails and opponents.',
  m_vid:
    'Opens on YouTube a video of about 14 minutes, made by @andsboy (all rights reserved to its author), presenting the story and universe of Galactik Football, for those discovering the series. External link, unrelated to the game. (In French.)',
  heat: 'Heat map: the areas of the pitch where the player plays most (the brighter the colour, the more time he spends there). It builds up match after match according to his position, his place in your line-up and his strong foot. With no history, it is a projection based on his position.',
  foot: 'The strong foot (left, right or two-footed) slightly affects performance: a player placed on the side of his strong foot gains a little, a player placed on the opposite side loses a little. Two-footed players have no penalty.',
  m_tour: 'A guided tour of the interface, narrated by Clamp, step by step, Gallery and card game included.',
  m_pref: 'Player display, events and default difficulty of new games.',
  m_news: 'The game\'s latest news.',
  m_lang: 'Changes the game\'s language (French or English). The page reloads and your game is saved first.',
  m_road: 'The planned updates, presented as a timeline.',
  ed_em:
    'The symbol that represents the club next to its name (table, calendar, messages). Choose a template, then change the shape, pattern, symbol and colours.',
  m_fb: 'Report a bug or suggest an idea. The report automatically includes the game version.',
  t_form: 'Your young talents: training focus, mentor and promotion.',
  t_stat: 'Club record, players, finances and records.',
  stat: 'All the statistics of your game: club record, players, finances and records. They are recorded after every match.',
  eqt: 'Your squad. Click a column header to sort, a player to open his profile. Starters are highlighted. Change view (General, Attributes, Season) with the menu.',
  eqi: 'Summary of your team: ratings, age, value, health and fitness, number of players per position and the best of the season.',
  eqr: 'Automatic analysis of your team: what works and what is missing (depth by position, age, level, health, morale).',
  plt: 'Set up your team: tap or drag a player to swap him, choose a formation at the bottom, and check the depth of each position on the right.',
  pfa: 'The player\'s 9 attributes, rated out of 20: green = very good, red = weak. For a goalkeeper, “Finishing” becomes “Reflexes”. They affect play: Finishing and Reflexes (shots, saves), Passing and Vision (midfield, chances), Tackling and Physique (defence, injuries), Speed and Dribbling (attack), Determination (end of match), Stamina (fatigue). Only what is above or below the overall rating counts: training on a focus improves it.',
  pfmo: 'Morale slightly affects performance. It rises with wins and playing time, and drops with defeats or a substitute role.',
  pfco: 'The player\'s energy: the lower it is, the worse he performs and the higher his injury risk. It recovers between matches.',
  pffl: 'The Flux is the strength of the player\'s power. Compatibility shows how well it matches his team\'s Flux. Paradisia: multiflux, compatible with everything. Pirates: no Flux.',
  pfsu: 'Current injury and number of sin bins (5 minutes off the pitch) this season.',
  pfi: 'Summary of the player\'s situation: origin, Flux, contract, potential.',
  pfd: 'Expected rating trend: the solid line rises towards the potential until about age 27, the dotted line shows a player who has reached maturity.',
  pfp: 'The ratings of his last 5 league matches as a starter (out of 10).',
  pfs: 'Statistics for the current season.',
  tvf: 'Your team on the pitch. Tap or drag two players to swap them. Select a player to move him higher or lower (up and down arrows) or slightly left or right (side arrows); a click on empty space or Esc deselects. The arrows and colours change depending on the instructions tab open on the right.',
  tvs: 'Choose a playing style: it sets mentality, pressing and instructions in one go.',
  tvq: 'The shape without the ball is the team\'s shape when defending. The captain wears the armband.',
  tvg: 'General settings: width of play (blue arrows), mentality (pitch tint), tempo, creativity and time wasting.',
  tva: 'Attacking settings: the yellow arrow shows passing directness, the orange arrows the wing play.',
  tvd: 'Defensive settings: the red line shows the height of the defence, the dotted line the start of pressing.',
  tvr: 'Each starter has a role with the ball and a role without the ball. The stars show how well it suits him.',
  tve: 'The players on the bench. Drag one onto a starter to swap them.',
  dc: 'Clamp\'s optional challenges: three 30-second mini-games (slalom, shots on target, goalkeeper reflexes), one attempt each per week. Bronze, silver or gold medal = progress and morale for the chosen player, and achievements in the Gallery.',
  t_dc: 'Clamp\'s optional mini-games, once a week.',
  ent: 'Sets each player\'s training: intensity (Rest, Normal, Intensive), focus to work on and position retraining. The “Progress” bar shows the way to +1 level; youngsters progress quickly, players over 31 decline.',
  entp: 'A programme changes the intensity of the whole squad at once. “Apply to” sets one group only (a position or an age bracket). Intensive = faster progress but dropping energy; Rest = energy goes back up.',
  enta: 'When a player drops below the chosen energy threshold, he rests on his own, then goes back to his setting as soon as he has recovered 20 energy points. Your original setting is never changed.',
  xp: 'The small gauge under the card shows the player\'s experience: at 100%, he gains a level. Training raises it every day (faster for youngsters and with Intensive intensity).',
  pre: 'A preset remembers the formation, starters, mentality, pressing and instructions. You can load it from the Planner or just before a match\'s kick-off.',
  eqs: 'Ranking of your players over the current season for the chosen statistic.',
  rk: 'Rankings for the current season, calculated after each match: scorers, assisters, saves, teams…',
  ac: 'Your young talents improve every day. Choose their training focus, give them a mentor then promote them to the first team.',
  m_inst:
    'Installs the game on your PC like an app, with its own window and icon (Chrome or Edge).',
  m_quit:
    'Automatically saves the current game then shows a goodbye message (you can then close the tab).',
  mbox: 'The club\'s messages. Each message comes from an entity with its address (board, medical department, press, clubs, sponsors…). Folders: all, unread, followed (⭐) and “to handle” (messages waiting for a reply). Use the search and the arrows to browse.',
  orig: 'Flux (Fl) = strength of the player\'s special power, tied to his planet of origin. Stamina = physical capacity to cope with matches (attribute). Energy = current freshness (bar). Compatibility = how well a player matches a Flux: 100% for the one from his origin (and for every Flux if the player comes from Paradisia, which has the multiflux; the Pirates have no Flux), less for the others, and harder the stronger the team is. When changing team, he may reject the new Flux: mild discomfort (🤢) for a few matches if compatibility is at least 30%. Below 30%, the rejection becomes severe and gradual: the player may be unable to play for several matches, up to a whole season at around 5%.',
  chc: 'The club budget, in millions (M) and thousands (k). Earned every match (TV rights, ticketing, bonuses, sponsors, shop, depending on the division), spent on wages, transfers, staff and works. Details in Finances. When it changes, the amount earned or spent appears just below.',
  chf: 'Board confidence (0 to 100%). It rises with wins and objectives achieved, drops with defeats and missed objectives. Very low, it leads to dismissal. Details in Manager.',
  chd: 'The game date. Matches take place about once a week: in between, “Continue” moves forward one day per click.',
  go: 'Moves the game forward to the next event: on match day it becomes “Play the match”, otherwise it moves forward day by day and stops if an offer arrives. On tablet and mobile, it is at the bottom of the screen.',
  w_mail: 'Your last 6 messages. Tap one to read it in the inbox.',
  w_club: 'The next league match with its date, or your strongest player.',
  w_table: 'Extract of the table around your club. The › button opens the full table and the Cup.',
  w_mkt:
    'Club offers awaiting your reply and the state of your credits. The › button opens the transfer and loan market.',
  w_car:
    'Board confidence, season objective, titles and difficulty. The › button opens the honours and achievements.',
  w_gest:
    'Level of your facilities: stadium, shop, sponsors and staff. The › button lets you upgrade them.',
  titu: 'The 7 players on the pitch, in formation order: goalkeeper, defenders, midfielders, forwards.',
  remp: 'The players on the bench. Drag a substitute onto a starter (or tap both) to swap them. Double-click: the player goes to the best spot.',
  tnote:
    'Average overall rating of the 7 starters. It updates live with every change, even during a match: green if it rises, red if it drops.',
  dnd: 'Drag a player\'s card onto another to swap them. Green: suitable position. Dotted orange: out of position, the player will be less effective (−25%) but you are still free to do it. During a match, substitutions are limited to 3.',
  sty: 'Choosing a style sets mentality, pressing and instructions in one go. You can then change everything by hand (the style becomes “Custom”). The shape without the ball is the shape the team takes when defending: if it is very different from the shape with the ball, the defence is reinforced but dropping back is tiring.',
  cons: 'Team instructions are set by phase: with the ball, transitions (just after winning or losing the ball) and without the ball. Each setting has pros and cons. Hover over a setting to read its effect.',
  role: 'A player\'s role changes the way he plays, with and without the ball (e.g. False nine, Wing-back, Sweeper keeper). The stars show how well it suits his attributes. Individual instructions add a little nuance. The “Height” menu (five levels) and the “Side” menu (three levels) shift the player on the pitch with a slight effect on the match: higher = more attack, less defence, more fatigue. The shirt number is chosen here (1 to 99); if a teammate already has it, you swap numbers.',
  cris: 'One touchline shout every 10 minutes, for the whole team. Its effect lasts 10 minutes. Use it according to the score and the state of the team.',
  ana: 'Action zones: where the ball is played for each team. Momentum: who is on top, in 5-minute slices (bars upwards for the home team).',
  mstat: 'Live match statistics: possession, passes, shots, shots on target and fouls.',
  moral:
    'The player\'s mood. It rises with wins and playing time, drops with defeats and the bench, and slightly affects his performances.',
  contrat:
    'Time remaining, wages paid every match and market value. When a contract ends, the player leaves.',
  prets:
    'Borrow a player from another club for a limited time (fees paid in advance) or loan out a substitute to earn fees.',
  palm: 'History of your seasons: final position, points and Cup winner.',
  succ: 'Special objectives to unlock over the seasons.',
  ops: 'Your last 12 financial transactions, with the matchday and the amount.',
  t_ov: 'Summary of your club at a glance.',
  t_mail: 'Club messages, offers and events.',
  t_tac: 'Formation, line instructions, individual instructions and use of the Flux.',
  t_club: 'Your squad, the next match and quick settings.',
  t_cal: 'Every matchday of the season with the scores.',
  t_mkt: 'Recruitment, loans, player sales and staff.',
  t_car: 'Board confidence, honours and achievements.',
  scout: 'The club\'s observed tactics: formation with and without the ball, mentality, pressing, style and main instructions. Computer-managed clubs keep standard instructions; only their formation changes. No effect on the match: it\'s information to prepare your line-up.',
  adv: 'Search for a club or a player and view the full profile of any opponent at any time: table position, form, tactics, players to watch and player cards. You can also click a club in the League table.',
  t_table: 'League table and League Cup.',
  t_gest: 'Stadium, sponsors and merchandise shop.',
  t_fin: 'Income, expenses and cash curve.',
  t_match: 'The live match with pitch, commentary and statistics.',
  t_tuto: 'The game\'s full tutorial.',
  modes:
    'Galactik League: you run a club. Galactik Cup: you run a planet\'s national team, in a World Cup format (4 groups, then quarter-finals, semi-finals and final), made up only of players born on that planet (whatever their club). Both: you manage a club and its planet\'s national team, and switch from one to the other; fatigue and injuries are shared.',
  col: 'Primary colour = background and accent of the interface when you run this team; secondary colour = accents and secondary buttons. Text contrast is adjusted automatically. Avoid a colour too close to another team\'s so it is easy to recognise.',
  df: 'Easy: opponents −2 levels, income +20%, wages −15%. Hard: opponents +2, income −15%, wages +15%. Set when the game is created.',
  car1: 'If board confidence drops too low after a missed objective, you are sacked. Only one “last chance” is granted per game.',
  fo: 'Flux usage instruction: Saved = about 4 actions out of 10, more often at the end of the match, little fatigue; Moderate = about 55% of actions; Abundant = about 3 actions out of 4 but your players tire faster. The rate rises with an attacking mentality, high pressing and when you are trailing, and drops when you are leading.',
  tcgon: 'Turns on the Galactik Cards card game for this career: a Cards tab, a 3-card booster at the end of each match, a collection and duels against the AI. This choice is set when the game is created.',
  tcg: 'Your career\'s card game. Open your boosters, build your decks and take on the AI in duels: 3 goals to win. Achievements, Collector and Legend cards are tracked in the Gallery.',
  t_tcg: 'Card game: boosters, collection, decks, duels and rules explained by Clamp.',
  t_gal: 'Gallery: titles, achievements, decorations, balls, Hall of Fame and card game rewards, in tiles.',
  ves: 'Duos and rivalries in your squad, born from your choices in the dressing-room scenes. Each duo fielded in the starting line-up gives +2% strength, each rivalry −2% (±6% max).',
  auc: 'Live auction: the highest bidder at the end of the countdown gets the selling club\'s agreement. A bid in the last seconds resets the countdown to 4 s. Your bid plus the signing bonus must fit within your credits.',
  tifo: 'Supporters\' banner before a big match (derby, classico, semi-final, final). Once unfurled, it appears in the stand during the match and gives Morale +3 to the whole squad. Optional.',
  hof: 'Club legends: players who retired with you after 5 seasons, or with 60 goals + assists, or 2 individual titles. Retired number: nobody will wear it again. Statue: 300 k, home ticketing +3%, 3 max.',
  pso: 'Penalty shootout: 5 kicks each, then sudden death. When shooting, tap a zone of the goal then stop the gauge in the green zone. When the opponent shoots, choose your goalkeeper\'s dive.',
  evt: 'Turns on or off the rare events inspired by the series (police raids, sabotage, meteorites…). This choice is set when the game is created.',
  spn: 'A sponsor pays credits every league match for the length of the contract (10 matches, 1 season or 2 seasons; the length of a season depends on the number of teams in the League, the list shows the matches remaining). Maximum 3 sponsors; offers change every matchday.',
  shp: 'Investing in the shop increases sales of shirts, scarves, mugs and posters every match. The income also depends on board confidence.',
  fin2: 'All your transfers and loans this season: player, rating, club involved, amount and date. The figures at the bottom sum up your spending and earnings.',
  mt2: 'Transfers between opposing clubs this season: player, rating, club left, club joined, amount and date.',
  chm: 'The table of your division (one tab per division). Green: the top 3, who go up if they have the licence; red: the bottom 3, who go down; gold: the leader; gold line: places within the board’s target. “Form” gives the last 5 results. The arrow next to the position shows the change since the previous matchday: ▲ +N green, ▼ −N red, = orange.',
  chm2: 'The best players at your club this season. The average rating covers the last 5 matches.',
  rtn: 'Each starter gets a rating out of 10 at the end of the match, based on his goals, assists, saves, the team\'s result and goals conceded. The star marks the player of the match. The average rating of the last 5 matches appears on the player\'s profile.',
  mt3: 'An offer has two parts. The selling club first replies within 2 to 4 days about the transfer fee (agreement, refusal or counter-offer). Then the player considers his terms: signing bonus, wages per match, title bonus (paid if you win the league) and contract length. He may accept, refuse or ask for better wages; each counter-proposal must be handled within 3 days. Nothing is paid before the final agreement.',
  mt1: 'The highest-rated players on the market right now. Tap a row to open it in the search, or the star to follow him.',
  fin1: 'Season review: income and expenses by category, and your cash curve match after match.',
  form: 'Layout of your 6 outfield players in front of the goalkeeper (e.g. 2-3-1 = 2 defenders, 3 midfielders, 1 forward). More defenders = more solid; more forwards = more goals but more risk. 7 formations are possible, with 1 to 3 players per position.',
  ment: 'Your mindset: Defensive (don\'t concede), Balanced, Attacking (score). Changes the strength of your attack and defence.',
  press:
    'How intensely you win the ball back. High = stronger midfield, but your players tire faster.',
  fedit:
    'The team\'s special effect. Choose an effect brick, then customise its name and description.',
  lvl: 'Overall team strength, from 1 to 20. Used to generate the players and set the objectives.',
  squad:
    'Your squad. The 7 highlighted players are starters, the others are substitutes. Tap two players to swap them.',
  legend:
    'Columns: position (GK goalkeeper, DEF defender, MID midfielder, ATT forward) · name (★ = character from the series, ✦ = fictional player, 🩹 = injured) · ⚽ goals · Fl = player\'s Flux · bar = energy · big number = rating.',
  res: 'Scores of the other matches on the current matchday.',
  staff: 'Employees who improve your club. Each level costs more (maximum level 5).',
  sc: 'Coach: helps your players progress more between seasons.',
  sk: 'Physio: your players recover more energy after each match and get injured less.',
  sa: 'Analyst: gives a bonus to the strength of your attack and defence.',
  sy: 'Academy: two young talents join the squad at the end of each season; the higher the level, the better they are.',
  stade:
    'The bigger the stadium, the more home-match takings increase. They also depend on the ticket price and board confidence.',
  stad: 'The bigger the stadium, the more spectators it holds and the more home takings increase. Each level costs more than the previous one (5 levels).',
  tk: 'An expensive ticket brings in more per spectator but fills the stadium less.',
  mks: 'Every player available this season: those from other teams and free agents. Teams that join the League later only appear from their season. Search for a name or filter by team, Flux, planet, position and rating. Tap a player to see his profile, “Offer” to negotiate: the club rarely sells below the player\'s value.',
  rsv: 'The reserves hold up to 15 players on top of your squad: they are neither starters nor substitutes and don\'t play matches. They are still paid and can be recalled, swapped with a squad player or loaned out. Only changes outside matches are possible.',
  mkt: 'Free players to sign; the price depends on their rating. Squad limited to 15 players. The list is refreshed regularly.',
  sv: 'Tap a player then set your terms: asking price, signing bonus, accepted payment and listing length (15, 30 or 45 days). The higher the total asked, the rarer the offers; they arrive by mail and in this tab. Keep at least 11 players.',
  sv2: 'A coloured dot marks the players who have received an offer. Consider the amount and payment method (cash or two instalments, 60% then the balance 30 days later), then accept, make a counter-proposal (the club may withdraw its offer) or decline. An offer expires after 5 days.',
  next: 'Your next match. Click “Play the matchday”: the other matches of the matchday are played at the same time.',
  fluide:
    'The Flux is your team\'s special power: it triggers at random during matches, more often if your players have a good Fl.',
  conf: 'Board confidence (0-100%). It rises with wins and drops with defeats.',
  obj: 'Position to reach in the table at the end of the season. Objective achieved = bonus of 1.5 M.',
  spons: 'Credits earned every match thanks to a sponsor accepted by mail.',
  cred: 'The club budget, shown in millions (M) and thousands (k): earned every match (TV rights, win bonuses, ticketing, sponsors, shop, more so in higher divisions), spent on transfers, staff and stadium. It counts for the licence and must never be negative after the last match of the season.',
  pts: '3 points per win, 1 per draw, 0 per defeat. Ranking by points, then goal difference.',
  diff: 'Goals scored minus goals conceded. Used to break ties.',
  j: 'Number of matches played.',
  sub: '3 substitutions possible during a match: tap a starter then a substitute.',
  cup: 'After the league, the top 8 teams play a knockout cup (penalties if level). The winner earns 2.0 M.',
  ed: 'Create your own teams, players and Fluxes. Changes apply to a new game.',
  start:
    'Choose the team you will run. The higher its level, the stronger it is, but the more demanding the board\'s objective will be.',
  modtr:
    'Export your teams to a file, then import it on another device: the teams are added to the ones you already have.',
  cal: 'Your season calendar: the next three matches at the top, then the current month with the opponent, home (H) or away (A), the competition and the score of matches played. The arrows change month, “Today” goes back to the game date. The list at the bottom details the month\'s matches. A yellow dot marks a day when an event is scheduled (offer, sponsor, market, newspaper). Galactik Cup matches are played at Genesis Stadium, a neutral ground.',
  pitch:
    'Pitch seen from above, in the colours of the match planet. The passes, shots and saves shown match the match log text exactly. “Replay the action” shows the last shot again in slow motion. Everything is set in Settings > Match animation.',
  edteams: '“Edit” changes a team, “+ New team” creates one.',
};
// Fabrique la petite bulle « ? » pour une clé d'aide.
// Les bulles d'aide « ? » restent entièrement visibles : jamais cachées derrière le menu ni coupées par les bords.
(function () {
  const place = (e) => {
    const h = e.target && e.target.closest ? e.target.closest('.hp,.gtw') : null,
      t = h && h.querySelector('.tip');
    if (!t) return;
    t.style.transform = 'translateX(-50%)';
    const r = t.getBoundingClientRect(),
      sb = document.querySelector('.sb'),
      sr = sb ? sb.getBoundingClientRect() : { right: 0 },
      minL = Math.max(8, sr.right > 0 && !sb.classList.contains('open') ? sr.right + 8 : 8),
      maxR = window.innerWidth - 8;
    let dx = 0;
    if (r.left < minL) dx = minL - r.left;
    else if (r.right > maxR) dx = maxR - r.right;
    if (dx) t.style.transform = `translateX(calc(-50% + ${Math.round(dx)}px))`;
  };
  document.addEventListener('mouseover', place);
  document.addEventListener('focusin', place);
})();
const hp = (k) => `<span class="hp" tabindex="0">?<span class="tip">${HELP[k]}</span></span>`;
// Tableau qui dit où coller les bulles « ? » : [texte repéré dans la page, clé d'aide].
const HP = [
  ['<h2>Origin and Flux', 'orig'],
  ['Starters</span>', 'titu'],
  ['Substitutes</div>', 'remp'],
  ['<b>Statistics</b>', 'mstat'],
  ['Morale: ', 'moral'],
  ['<h2>Contract', 'contrat'],
  ['<h2>Loans', 'prets'],
  ['<h2>Honours', 'palm'],
  ['<h2>Achievements', 'succ'],
  ['<h2>Latest transactions', 'ops'],
  ['<h2>Sponsors', 'spn'],
  ['<h2>Shop', 'shp'],
  ['<label>Formation ', 'form'],
  ['<label>Mentality ', 'ment'],
  ['<label>Pressing ', 'press'],
  ['<label>Flux ', 'fedit'],
  ['<label>Level ', 'lvl'],
  ['<h2>Squad', 'squad'],
  ['contenu fictif.', 'legend'],
  ['<h2>Matchday results', 'res'],
  ['<h2>Staff', 'staff'],
  ['<span class="mu">end-of-season progression</span>', 'sc'],
  ['<span class="mu">recovery</span>', 'sk'],
  ['<span class="mu">team strength</span>', 'sa'],
  ['<span class="mu">young talents at the end of the season</span>', 'sy'],
  ['<h2>Stadium', 'stade'],
  ['(more expensive = fewer people)</span>', 'tk'],
  ['<h2>Transfer market', 'mkt'],
  ['Next match: ', 'next'],
  ['🌀 Flux: ', 'fluide'],
  ['Board confidence: ', 'conf'],
  ['Objective:', 'obj'],
  ['Sponsor: ', 'spons'],
  [' M</b>', 'cred'],
  ['<th>Pts', 'pts'],
  ['<th>GD', 'diff'],
  ['<th>P', 'j'],
  ['Substitutions left: ', 'sub'],
  ['Team rating</span>', 'tnote'],
  ['<span>Tip:</span>', 'dnd'],
  ['<b>🏆 League Cup', 'cup'],
  ['Mod editor</h1>', 'ed'],
  ['Galactic League.', 'start'],
  ['<h2>Transfer my teams</h2>', 'modtr'],
  ['<h2>Teams', 'edteams'],
];
// Insère automatiquement les bulles d'aide dans le HTML d'une page.
const addHelp = (h) => {
  if (V.tab == 'mkt')
    h = h.replace(/<h2>Stadium<\/h2><div class="card">[\s\S]*?<\/div><\/div>(?=<h2>Staff)/, '');
  HP.forEach(([s, k]) => {
    if (h.includes(s)) h = h.split(s).join(s + hp(k));
  });
  if (V.vw == 'l' && h.includes('<div class="pg">')) h = h.split('<div class="pg">').join('<div class="pg l">');
  return h;
};
// Textes du Tutoriel.
const TU = [
  [
    'Aim of the game',
    'You run a club in the Galactic League, split into 6 divisions from the Academy League to the Supernova League: pick the team, choose the tactics, manage the money and aim for the objective set by the board. Every “?” in the game explains the element next to it: hover over it (or tap it on mobile).',
  ],
  [
    'Create a new career',
    'From the start screen, “New career” guides you through 5 steps, with a “Next” button at the bottom right. 1) Your manager: first name, last name and appearance (face visible in the frame). 2) His background: each background gives effects, summarised in the second frame. 3) The championship type: Galactik League, Galactik Cup or both, with a box to turn special events on or off. 4) The planet then the club: choose a planet on the left, then a club on the right; its presentation (bio, Flux, level, division) is shown in the frame, along with the difficulty. You can start in the club’s division or start again from the Academy League, at the very bottom. 5) The save slot: choose one of the 5 slots, then start the game. Teams from the mod editor appear in the list of clubs.',
  ],
  [
    'Install the game',
    'On the start screen, the “Install on mobile or tablet” button explains in a few lines how to add the game to the home screen (Android with Chrome, iPhone and iPad with Safari). Once installed, it opens full screen and also works offline once loaded. On PC, Galactik Manager is also available as a Windows application: download the installer (the “…_x64-setup.exe” file) from the Releases of the game’s GitHub repository, then run it. The game opens in its own window, without a browser, with an icon in the Start menu. On first launch, Windows may show a warning: click “More info”, then “Run anyway”. The application’s saves are separate from the browser’s: export them, then import them to move from one to the other.',
  ],
  [
    'The tabs',
    'The side menu is arranged in three groups. General: Overview (home and next match), Inbox (club messages), Tactics (formation and positioning), Squad (squad and dressing-room life), Opponents (profiles and tactics of every club), Calendar (matchdays and scores). Club: Transfers (offers, sales, loans and staff), Manager (career and skills), League (table and cup), Club management (stadium, sponsors and shop), Academy (youth academy), Training (programmes and per-player settings), Clamp\'s Challenges (optional mini-games), Finances (income and expenses), Statistics, Gallery (rewards). Match and help: Match (the live match), Cards (the Galactik Cards game, if turned on), Settings, Help (this page).',
  ],
  [
    'Play a matchday',
    'In Club, click “Play the matchday”. The other fixtures are simulated, and your match starts live in the Match tab. Press “Kick-off”. The match lasts about 2 to 3 minutes and stops at half-time so you can change tactics or players; you can also pause it at any time. On tablet and mobile, the main button (“Continue”, “Play the match”) is a big button at the bottom of the screen, under your thumb.',
  ],
  [
    'The squad and the players',
    'Each player has a position (GK goalkeeper, DEF defender, MID midfielder, ATT forward), a rating (the big number, the higher the better), energy (the bar: it drops when he plays, rises when he rests) and a personal Flux (Fl). A player placed out of position loses 25% of his rating. The player\'s profile shows his form ratings, his statistics, his heat map and his management (role, captain, Flux); training is set in the Training tab. The small experience bar shows when he gains a level, up to his potential. Attributes affect the match: Finishing and Reflexes (shots, saves), Passing and Vision (midfield), Tackling and Physique (defence), Speed and Dribbling (attack), Determination (end of match). The training focus chosen (Training tab) improves them.',
  ],
  [
    'Tactics',
    'The game is played 7-a-side: 1 goalkeeper and 6 outfield players. The formation describes the layout (2-3-1 = 2 defenders, 3 midfielders, 1 forward). Mentality shifts strength between attack and defence. Pressing strengthens midfield but is tiring. In Tactics, tap two players to swap them; a player in red is out of position. 7 formations are possible (1 to 3 players per position). On the pitch, tap a player: his arrows move him higher or lower (two notches) or slightly left or right (one notch), player by player, with a real effect on the match; a click on empty space or the Esc key deselects. Three views: Team (formation and positioning), Instructions (general, attacking and defensive strategies, and shape without the ball) and Roles. Favourite line-ups are saved as presets in the Planner. In Instructions, the “line of engagement” sets the height from which the team presses the opponent.',
  ],
  [
    'The live match',
    'The pitch seen from above shows your team in purple and the opponent in orange. The commentary describes each action. You can pause, change the speed and the mentality, and make 3 substitutions. Substitutions are made by tapping or dragging a starter onto a substitute. During the pause, “⚙ Tactics” opens the pitch, substitutes, instructions and roles to change the tactics (the formation stays fixed, substitutions are still limited to 3). The commentary keeps the last 7 lines and the “Manage the team” button takes you to the players. A touchline shout is possible every 10 minutes, the assistant gives advice every 15 minutes and the analysis shows where the ball is being played.',
  ],
  [
    'The Fluxes',
    'Each team has a different special power, described in the Squad tab, except the Pirates, who have no Flux (they make up for it with physique and stamina). It triggers at random during the match and is announced in the commentary (✨ for an attack, 🌀 for a defence). In Tactics or during the match, set the Flux usage: Saved, Moderate or Abundant.',
  ],
  [
    'Calendar and table',
    'Each club plays the 9 other clubs in its division twice (home and away): 18 matchdays. Win = 3 points, draw = 1, defeat = 0. The calendar shows the other teams\' scores. In the League, one tab per division lets you follow every division. In the League, an arrow shows each club\'s change since the previous matchday: ▲ +N in green when it climbs, ▼ −N in red when it drops, = in orange when it stays put. At the end of the season, click “New season” in the League. The calendar is laid out as a monthly grid: tap a day to see its details.',
  ],
  [
    'Divisions, promotions and relegations',
    'The League has 60 clubs in 6 divisions of 10, from bottom to top: Academy League, Orbital Division, Stellar Division, Galactik League 2, Galactik League and Supernova League, the top division. At the end of the season, the top 3 in each division can go up if they obtain the licence for the division above (green zone of the table), and the bottom 3 go down (red zone). If a club near the top lacks the licence, it stays in its division and a club near the bottom of the division above is reprieved. A mail sums up the promotions and relegations of every division.',
  ],
  [
    'Club licence',
    'To go up, you need the licence for the target division: a stadium level and a minimum budget, checked right after your last match of the season (spending done afterwards does not count). Orbital Division: stadium 2 and 1 M; Stellar Division: stadium 3 and 3 M; Galactik League 2: stadium 4 and 6 M; Galactik League: stadium 5 and 12 M; Supernova League: stadium 6 and 25 M. A mail gives an update at mid-season. Beware: if the budget is negative after the last match, the board fires you and the game is lost.',
  ],
  [
    'Foreign player quota',
    'A player is foreign when his planet of origin is not your club’s (an Akillian player coming from another Akillian club does not count). The lower the division, the fewer you may have outside the reserves: 1 in the Academy League, 2 in the Orbital Division, 3 in the Stellar Division, 4 in Galactik League 2, 5 in the Galactik League and 6 in the Supernova League. Beyond that, signing is blocked. If your squad exceeds the quota (after a relegation, for example), a window makes you move foreign players to the reserves: they no longer play but can be sold or loaned. Computer clubs also respect the quota.',
  ],
  [
    'Messages (✉️)',
    'The club writes to you: welcome, objectives, sponsor offers (to accept or decline), injuries, press and board reactions, season review. A number shows unread messages. The inbox works like a mailbox: folders (unread, followed ⭐, to handle, bin), search, and choice of replies for some messages (board, medical department, press, academy). A message awaiting a reply carries the “Reply required” badge: until you have replied, the “Continue” button becomes “Reply to the mail” and the game cannot move on. After your reply, a green or red box sums up what it changed. Press articles come from Arcadia News and are signed by journalist Callie Mystic. When a mail is about a player (a loan rumour, for example), his card is shown under the message and his name is highlighted in the text. After each of your matches, Brenn Castellan, the assistant coach, sends you a report: the player who shone, his rating, your league position and your current run. Attached: the score with the scorers, the match stats as head-to-head bars, the three key players rated with stars (tap one to open his profile) and two shortcuts, “View full report” and “View squad”. These reports can be turned off in Settings › Notifications.',
  ],
  [
    'Money, transfers and staff',
    'The club’s money is shown in millions (M) and thousands (k). It is used to sign players and improve the staff (coach, physio, analyst, academy). To sign someone, you submit an offer in Transfers: the selling club replies within 2 to 4 days, then the player considers your terms (signing bonus, wages, title bonus, length). Counter-proposals are handled in the Offers tab. To sell a player, use the Sale tab. You earn money by playing, winning and through sponsors; the higher the division, the bigger the match income (×0.8 in the Academy League, up to ×3 in the Supernova League). The Player database tab in Transfers lets you search for any player in the game and view his profile, without being able to buy him.',
  ],
  [
    'The stadium',
    'The stadium has 8 levels, from 2,000 to 50,000 seats: expanding it increases the home takings, and you need a big enough stadium to obtain the licence for the division above. The ticket price affects attendance: too expensive, and the stadium empties.',
  ],
  [
    'Injuries',
    'After a match, starters can be injured for several matchdays (🩹). They are replaced automatically. A good physio reduces the risk.',
  ],
  [
    'The cup',
    'Once the league is over, start the League Cup from the League tab: the top 8 teams in your division face off in a knockout. The Galactik Cup brings together the national teams (Snow Kids, Shadows, Lightnings, Xenons…) and is played like a World Cup: group stage, then quarter-finals, semi-finals and final. 7 days before it starts, the player most often named player of the match at the last Galactik Cup is invited to draw the groups: if he plays for your national team, you choose whether to send him (morale, board confidence and image bonus) or decline. All Galactik Cup matches are played at Genesis Stadium, on neutral ground: no home advantage and no ticketing income. In the knockout stage, a draw at the end of normal time leads to extra time of 2 × 10 minutes with golden goal, then a playable penalty shootout (aim, power gauge, goalkeeper\'s dive). 3 days before, Callie Mystic sends you the draw with your opponents and the date of your first match.',
  ],
  [
    'Mod editor and team transfer',
    'On the start screen, the mod editor lets you create teams (name, level, colours, Flux, players). A team you create then appears in the club choice of any new career, on this device. To get it elsewhere (PC, tablet, mobile): in the editor, “Transfer my teams” card, export your teams to a file, then import that file on the other device with “Import a teams file”. Importing adds the teams to those already there; a team with the same name is replaced. An imported team is used in a new career, not in a game already under way. Whoever hosts the game can also put files in the “mods” folder to offer teams to every player.',
  ],
  [
    'Tactical instructions',
    'In Tactics, set instructions per line (defence, midfield, attack) and one instruction for each of your 7 starters (Normal, Attacking, Defensive). They change the balance between possession, shots and solidity.',
  ],
  [
    'Calendar and days without matches',
    'Matches take place about once a week, with a winter break. Between two matches, the “Continue” button moves forward one day per click, up to match day: make the most of it for transfers, tactics, training and other clubs\' results in the Cal. tab. Players\' energy and progress move forward every day.',
  ],
  [
    'Career, difficulty and market',
    'The Career tab shows board confidence, honours and achievements. A missed objective with very low confidence leads to dismissal (one last chance per game). The difficulty (Easy, Normal, Hard) is chosen at creation. Other clubs also trade players: major transfers are reported by mail.',
  ],
  [
    'Flux, origin and nausea',
    'Each player comes from a planet and masters the Flux of his origin perfectly (100%). His profile ⓘ shows his compatibility with the 14 Fluxes. When he changes team, he may reject the new club\'s Flux: the stronger the team, the more likely it is. He then feels mildly unwell (🤢) for a few matches, then takes on that Flux. Below 30% compatibility, the rejection is severe: the player may be unable to play for several matches, up to a whole season at around 5%. The market and loans show each player\'s compatibility (🧬) with your Flux, with a filter to keep only the most compatible. Two origins are exceptions: Paradisia players have the multiflux (100% compatible with every Flux, never rejected) and Pirates players have no Flux (no nausea, no compatibility with other Fluxes, but more physique, stamina and determination). Don\'t mix them up: Flux (power), Stamina (physical attribute) and Energy (current freshness).',
  ],
  [
    'Training, morale and derbies',
    'Each training day moves each player\'s gauge towards +1 level (youngsters progress quickly, players over 31 decline): everything is set in the Training tab. Morale (😀 to 😠) rises with wins and playing time, drops with defeats and the bench, and affects performance: an unhappy player may ask to leave. Derbies (Snow Kids–Tigres Rouges, Snow Kids–Shadows, Lightnings–Xenons, Technodroids–Vortex, Pirates–Shadows) have more chances, more fouls and +40% ticketing.',
  ],
  [
    'The Training tab',
    'It lists all your players, as rows: energy, progress towards the next level (“+1 level in ~64 d” or “Potential reached”), intensity (Rest, Normal, Intensive), focus to work on and position retraining. Team programmes set the whole squad in one click (Recovery, Balanced, Intensive, Youth first) and “Apply to” sets a group (a position or an age bracket). Auto-rest rests a player on his own below an energy threshold (50, 60 or 70%) until he has regained 20 points. Filter by position and sort by rating, age, energy or next level. Goalkeepers follow all of this, except position retraining, which is impossible for them. Tap a name to open the player\'s profile.',
  ],
  [
    'Selling a player',
    'In Transfers > Sale, tap the card of the player to sell then set your terms: asking price, signing bonus, accepted payment (cash or two instalments) and listing length (15, 30 or 45 days). The player stays on the market: clubs send their offers, announced by a mail, a red dot on the tab and a counter on the player. Each offer shows the amount, the bonus, the payment method (two instalments: 60% straight away, the balance 30 days later) and the deadline (5 days). You can accept, make a counter-proposal (+10% or +25%, which the club may refuse) or decline. The higher the total asked, the rarer the offers. Always keep at least 11 players.',
  ],
  [
    'Offers for your players',
    'A few times a season, a club spontaneously offers by mail to buy one of your players. The player may refuse to leave (happy starter, weaker club); if he accepts, you can accept the offer, make a counter-proposal (+20% or +40%, which the club may refuse) or decline. Always keep at least 11 players.',
  ],
  [
    'Events',
    ' Rare events inspired by the series can happen before or during a match: a police raid on the Pirates (match stopped, 1 point each), Shadow sabotage, a meteor shower, a power cut, a pitch invasion, a missing player, a suspicious offer. They also happen in other clubs\' matches: you are then informed by a news mail.',
  ],
  [
    'Saves',
    'The “Saves” button (Club tab or start screen) opens 5 manual slots and an autosave, updated after each match. Saving over a slot already in use asks for confirmation. Saves stay in this browser; export them to play on another device. A save that contains a mod team only loads if that team is still available (team created in the editor or a file in the “mods” folder). For security, a save imported from a file (.json, 8 MB maximum) is checked: any suspicious content is removed and the game tells you. Saves created before the League with divisions are no longer compatible.',
  ],
  [
    'Management and finances',
    'The Manage tab is presented as a web page in your club\'s colours: Match (stadium, ticket price), Sponsors (up to 3 contracts of 10 matches, 1 season or 2 seasons, each with its logo) and Merchandise shop (shirts, scarves, mugs, posters, in your colours) with 5 investment levels each. The staff (coach, physio, analyst, academy) is upgraded in Transfers, Staff tab. The Finances tab details all your income and expenses for the season.',
  ],
  [
    'Loans',
    'In Market > Loans, borrow a player from another club for 6, 12 or 18 matches (fees paid in advance, wages paid by you). From a substitute\'s ⓘ profile, offer him on loan: you earn fees. With a purchase option, a borrowed player can be bought outright before the end of the loan; your loaned-out players can be bought by the borrowing club. At the end of the loan, the player returns to his club.',
  ],
  [
    'Profile and contracts',
    'Tap the ⓘ on a card to open the full profile: detailed attributes, season statistics, contract (length, wages per match, value). Wages are paid after each match. You can extend a contract (one attempt per season, agreement not guaranteed); a player whose contract expires leaves the club at the end of the season.',
  ],
  [
    'Series content and fictional content',
    'The game mixes elements from Galactik Football with content invented for it. The ★ symbol marks a character from the series. The discreet ✦ symbol marks fictional content: a player, team (most League clubs, Vortex, Comet) or event imagined for the game. Hover over it as a reminder. Without a symbol, a team name comes from the series; statistics are always the game\'s adaptation.',
  ],
  [
    'Accessibility and comfort',
    'In the left-hand menu, “Text” enlarges the whole interface by 15% and “Contrast” makes secondary text and borders more visible (on by default). Your choices are remembered in this browser. Important information never relies on colour alone: each position has its abbreviation, each gauge shows its value on hover and a weak state is marked in red AND in the tooltip. The “?” bubbles are easier to tap on mobile, and the keyboard (Tab, Enter) works with a visible focus outline. The game shows every successful action (a ✓ on the button you touched, the budget rolling with the amount earned or spent) and animates what changes instead of replacing it at once. The “Interface animations” setting (Settings, Controls) or your device’s “reduce motion” option turns them off.',
  ],
  [
    'Language and music',
    'The game is available in French and English: change the language in Settings › Display or with the 🌐 button on the main menu (the page reloads and your game is kept; older mails stay in their original language). Music is set in Settings › Music: on/off, volume, shuffle or in order, a notification of the current track, and for each track where it plays (menus, matches or both) or whether it is disabled. Every time the game starts, the first track is always “Galactik Football Anthem” by CallMeYusu; after that, playback follows your settings. The “Next track” button skips to the next song. Both volumes (sounds and music) go from 0 to 100%, one percent at a time, and follow your ear: 20% really sounds like 20% of the maximum. Each time the game starts, they go back to 20%.',
  ],
  [
    'The full-screen match',
    'During a match, the 3D view fills the whole screen. The board at the top shows the teams, the score, the clock and the competition logo. The buttons at the top open the Stats, Log, Line-up and Instructions windows: drag them by their title to move them, and use the pin to keep them in place and open; they are slightly transparent so you can see the pitch. Before kick-off, a window shows the line-ups.',
  ],
  [
    'Press conferences',
    'Before and after a match, journalist Callie Mystic asks you a question in a window. The questions vary: result, scorers, player of the match, state of the team. Your answer affects the mood at the club. The post-match one appears after “Continue”.',
  ],
  [
    'The opponents',
    'The Opponents tab lists every club, ranked. Type a club or player name to search. The profile shows the table position, form, next fixture, tactics (formation with and without the ball, mentality, pressing, style, instructions), players to watch, the likely line-up and the player cards. Computer clubs play with varied formations and a matching style (mentality, pressing, instructions). The same panel opens from the table or from the opponent\'s icon in “Next match”.',
  ],
  [
    'The Gallery',
    'The Gallery tab gathers all the career\'s rewards: club and player titles, achievements, kit decorations, bonus music, balls and, if the card game is on, its achievements, titles, the Collector and the Legend cards. Each reward is a tile: golden with 🏆 when earned, otherwise with a padlock 🔒, its condition and its progress. The counters at the top of the page take you straight to each section. Tap an unlocked kit decoration to use it, and choose the title shown under the club\'s name with “Choose the displayed title”. The Hall of Fame section gathers the club\'s legends (retired at the club after 5 seasons, or 60 goals + assists, or 2 individual titles): you can retire their number, or put up a statue of them (300 k, home ticketing +3%, 3 max). It also shows your supporters\' latest tifo.',
  ],
  [
    'Galactik Cards: the card game',
    'Galactik Cards is a collectible card game built into the career. It is turned on when creating a career (box ticked by default) and is automatically on in older saves. Everything happens in the “Cards” tab: Home, Boosters, Collection, My decks, Achievements and Rules. On your first visit, choose your starter deck from the 14 base clubs: this choice is final. During a duel, the career\'s “Continue” button is greyed out: finish the duel before moving the season on.',
  ],
  [
    'Galactik Cards: boosters and collection',
    'Each of your club\'s matches earns a 3-card booster: The Victory (the most Mythics), The Match or The Lose (the most Classics). The Myths costs 500 k from the club budget (3 cards including a guaranteed Chromatic, Prismatic or Legend) and The Legends is earned at the end of each season (1 card of a character from the series). Boosters pile up: open them whenever you like. The rarities: Classic (1 star), Chromatic (2, rainbow border and lightning watermark), Prismatic (3, pearly border and watermark), Mythic (4, golden). Characters from the series also carry an “original work” watermark. In Collection, “Sell duplicates” sells the extra copies for credits, keeping at least one copy and those used in your decks. Hover over a card (or long-press) to see it enlarged.',
  ],
  [
    'Galactik Cards: decks and duels',
    'A deck has 40 cards plus a goalkeeper, with at least 20 Player cards and 3 copies max per card. Create several in “My decks”. A duel is played against the AI: each turn, each side lays 3 cards face down; the attacker adds up his attack values (red), the defender his defence values (blue). Same-team or same-planet links give +5, both at once +10. Goalkeepers and Tactics have effects. The first to 3 goals wins. The “Rules” button opens the full rules, explained by Clamp.',
  ],
  [
    'Galactik Cards: achievements, Collector and Legends',
    'Card game achievements (duels won, boosters opened, collection…) earn credits for the club, titles to show under the club\'s name and Legend cards. The Collector: gather every player and goalkeeper of a team to unlock the Legends of its characters from the series. Event Legends are unlocked through feats in career matches (for example, winning a match with the Snow Kids unlocks Aarch). Legend cards never come out of boosters: a Legend player gets +5 in attack and defence, a Legend goalkeeper triggers his effect with one player fewer. Everything is tracked in the Gallery.',
  ],
  [
    'Clamp\'s Challenges',
    'The Clamp\'s Challenges tab, just after Training, is optional. Each week, Clamp offers three 30-second mini-games: slalom between cones, shots on target and goalkeeper reflexes, one attempt each. Choose the player who benefits: a bronze, silver or gold medal gives him +8%, +15% or +25% progress towards his next level and +3, +5 or +8 morale. Ten achievements to unlock appear in the Gallery.',
  ],
  [
    'Live auctions',
    'When you make an offer for a highly sought-after player (rating 78 or more, character from the series or prismatic card), a rival club may step in. A 20-second auction opens: outbid or give up. A bid in the last seconds resets the countdown to 4 s. If you win, the selling club accepts the final price and the player then considers your terms. If you lose, the rival signs the player.',
  ],
  [
    'Schedule, Arcadia News and dressing room',
    'Club events (offers, sponsors, market openings, newspaper) preferably fall on days without matches, and a yellow dot announces them in the calendar. Each week, Arcadia News publishes an issue by mail: tap “Read the paper” for the front page, the player of the week, the table, the rumour and the news in brief. Before some matches, a dressing-room scene asks you to decide: your choice affects morale and creates duos (+2% strength each when fielded together) or rivalries (−2%). Squad > Dressing room sums it up.',
  ],
  [
    'Supporters\' tifo',
    'Before a derby, a classico, a cup semi-final or final, your supporters prepare a banner. Choose a pattern (stars, lightning, flames, waves, planet, checkerboard), swap the club colours or not and write a slogan. Once unfurled, the tifo appears in the stand for the whole match (2D and 3D view) and gives Morale +3 to the whole squad. “Not this time” closes the window with no effect.',
  ],
  [
    'Glossary',
    'Rating: a player\'s strength. Energy: current fitness. Fl: the player\'s Flux. Credits: the club\'s money. Confidence: the board\'s opinion. Pressing: how intensely you win the ball back. Starter: player on the pitch. Substitute: player on the bench.',
  ],
];
// Page « Aide » (tutoriel).
function tutoView() {
  const o = V.tu ?? 0;
  return (
    (S ? '<div class="card"><button class="p" onclick="tourGo(0)">🎓 Start the guided tour</button></div>' : '<div class="card mu">The guided tour starts from within a game (“Guided tour” menu or Help page).</div>') +
    TU.concat(
      NBU()
        ? [
            [
              NB,
              '1-on-1 duel in a spherical arena, on evenings when your team has no match. Choose a champion from your squad. In each exchange, the attacker picks a shot (powerful, placed, curled) and the defender tries to guess it or block (fouls allowed). The first to 3 goals wins, the loser is knocked out of the tournament. Three duels per tournament.',
            ],
          ]
        : [],
    )
      .map(
        ([t, b], i) =>
          `<div class="card" style="cursor:pointer" onclick="V.tu=${o == i ? -1 : i};render()"><b>${o == i ? '▾' : '▸'} ${i + 1}. ${t}</b>${o == i ? `<div style="margin-top:6px">${b}</div>` : ''}</div>`,
      )
      .join('')
  );
}
// Étapes de la visite guidée racontées par Clamp (l'étape Galactik Cartes n'apparaît que si le jeu de cartes est activé) : [page affichée, titre, texte]. Chaque étape ouvre la page
// dont elle parle ; {N} est remplacé par le nombre d'étapes.
const TOUR = [
  [
    'ov',
    'Welcome, manager!',
    'Hi, manager! I\'m Clamp, and I\'m the one showing you around. I\'ll show you everything in {N} steps, and you can leave me whenever you like with “Skip the tour”. This is the Overview, your home page: inbox, next match, results, table, finances… Your mission: lead your club to the objective set by the board.',
  ],
  [
    'ov',
    'The menu',
    'The menu is your map of the world: every page of the game is here. The “Collapse the menu” button, at the bottom, switches from classic mode (icons and names) to drawer mode (icons only). On tablets, it\'s a ribbon of icons; on mobile, it opens with the ☰ button. And remember this: the little “?” everywhere in the game, hover over them or tap them, they explain every element.',
  ],
  [
    'mail',
    'The inbox',
    'All the club\'s mail arrives here: board, sponsors, medical department, press… Unread messages have a coloured dot and a tinted background; the list scrolls so you can find older ones. Careful, this matters: when a mail is waiting for a reply, it carries the “Reply required” badge, and the “Continue” button at the top right becomes “Reply to the mail”. You can\'t move the game on until you\'ve replied. Don\'t panic, I\'ll take you straight there!',
  ],
  [
    'club',
    'Your team',
    'Here\'s your squad: 7 starters and some substitutes. On each card, the 🧬 symbol shows the player\'s compatibility with your team\'s Flux (Paradisia is compatible with everything thanks to the multiflux, the Pirates have no Flux). Tap two players to swap them. Up to 15 players can be put in the reserves: they don\'t play, but you can bring them back outside matches or loan them out. A card\'s “i” button opens the profile: shirt number, tactical role, captain (there\'s always one on the pitch). The experience bar under the card: at 100%, he gains a level, up to his potential. And take a look at Squad › Locker room: before some matches, I’ll come and tell you what’s going on in the dressing room and you’ll have to decide. Your choices create partnerships (+2% strength when they play together) or rivalries (−2%).',
  ],
  [
    'tac',
    'Tactics',
    'Here you set the formation, mentality and pressing, choose a playing style, then fine-tune the team instructions (passes, tempo, defensive line, line of engagement…). On the pitch, a player in red is out of position. Tap a player to move him up, down or sideways with his arrows; a click on empty space deselects him. Everything is set before kick-off, and also during the match pause with the “⚙ Tactics” button.',
  ],
  [
    'adv',
    'The opponents',
    'A good manager prepares for his matches! In the Opponents tab, you can search for a club or even a player, then view the club\'s full profile at any time: table position, recent form, next fixture, tactics (formation with and without the ball, mentality, pressing, style, instructions), players to watch, likely line-up and cards for all its players. You can also click a club in the League table, or the opponent\'s icon in the Overview\'s “Next match” box.',
  ],
  [
    'ov',
    'Starting a match',
    'The “Continue” button, at the top, moves the calendar forward; when a match is due, it becomes “Play the match”. The Overview tells you whether you\'re playing at home or away. Before kick-off, journalist Callie Mystic, from Arcadia News, may hold a press conference with you: your answers affect morale and board confidence. The other matches of the matchday are simulated at the same time. On a tablet, this button is the big one at the bottom right of the screen.',
  ],
  [
    'ov',
    'The live match',
    'The match opens full screen, without the other menus, so you stay focused. Press “Kick-off”: you can pause, change the mentality or the Flux usage, and make up to 3 substitutions. Touchline shouts (one every 10 minutes), your assistant\'s advice and the match analysis help you react. Mails received during the match wait for you after the final whistle. Before a derby, a big clash or a cup semi-final or final, your fans offer you a tifo: pick the pattern, colours and slogan, it appears in the stand and gives +3 morale to the whole squad. And in the Galactik Cup knockout stage, there are no draws: extra time with golden goal, then a penalty shootout where you aim, set the power and make your keeper dive!',
  ],
  [
    'mail',
    'After the match',
    'Each player gets a match rating. The club writes to you: objectives, sponsor offers to accept or decline, interviews (Callie asks you questions about the match, the scorers, your team…), injuries, press reactions. When you reply, the outcome of your answer appears in a highly visible box, green if it\'s positive and red if it costs you: you understand straight away what your choice changed. My colleague Brenn Castellan, the assistant coach, also sends you a report after each match: the player who shone, the score, the stats and the key players, with a shortcut to the full report. And every week, Arcadia News publishes a new edition of the newspaper: “Read the newspaper” button in the mail.',
  ],
  [
    'cal',
    'Calendar and table',
    'Here you\'ll find every matchday and the other teams\' scores. Win = 3 points, draw = 1. A yellow dot announces an event scheduled that day: an offer, a sponsor, a market opening or a new edition of Arcadia News. At the end of the season, the top 8 teams play the League Cup.',
  ],
  [
    'mkt',
    'Transfers',
    'In the Transfers Overview, tap anywhere in a box (best available player, targeted player…) to go straight to the matching tab. In Search, tap a player to submit an offer: transfer fee, signing bonus, wages, title bonus and contract length. The selling club replies within a few days, then the player considers your terms; the Offers tab follows every negotiation. Nothing is paid before agreement. To sell, the Sale tab puts a player on the market and shows you the clubs\' offers. The Player database lets you view the profile of every player in the game, without buying. Watch out for highly sought-after players (rating 78 or more, characters from the series, prismatic cards): a rival club may outbid you. A 20-second auction then opens: raise your bid or give up, and beware, a bid in the last seconds restarts the clock! And watch the foreign player quota: the lower your division, the fewer players from other planets you can field (just 1 in the Academy League).',
  ],
  [
    'ent',
    'Training',
    'Here you organise the progress of the whole squad. Team programmes set the intensity in one click, auto-rest spares tired players, and each row lets you choose the intensity, the focus to work on and position retraining. The progress bar announces the next level.',
  ],
  [
    'dc',
    'My challenges',
    'This is my own little corner: Clamp’s Challenges! Every week, I offer you three 30-second mini-games, one attempt each: the slalom between cones, shots on target and goalkeeper reflexes. It’s optional, but worth it: choose the player who benefits, and a bronze, silver or gold medal gives him +8%, +15% or +25% progress towards his next level, plus +3, +5 or +8 morale. Ten achievements are waiting for you in the Gallery!',
  ],
  [
    'table',
    'League',
    'The detailed table, with an arrow showing how many places each club has gained or lost since the last matchday, each team\'s recent form, the league leaders and tracking of your next opponents. Click a club to open its profile: line-up, tactics and its players\' cards. The League has 6 divisions: one tab for each. In green, the 3 places that can go up (if you have the licence); in red, the 3 that go down. At the very top, the Supernova League!',
  ],
  [
    'fin',
    'Finances',
    'Income, expenses, cash curve and main items: everything you need to keep an eye on your budget, including the wages and bonuses promised to your players.',
  ],
  [
    'gest',
    'Management, shop and stadium',
    'Spend your credits wisely: expand the stadium, run the shop and the sponsors in Manage, and improve the staff (coach, physio, analyst, academy). Think about the licence: to go up, you need a big enough stadium (up to level 8) and enough budget right after your last match. And above all, never end the season in the red: that would be the end of the adventure!',
  ],
  [
    'car',
    'Your manager career',
    'Each match earns you experience. At each level, you gain a skill point to invest in the tree in the Manager tab: 2 branches to choose out of 5, passive bonuses, and characters who gain in confidence. Don’t forget the most important thing: the board sets you a goal each season. Its confidence rises with good results and drops with bad ones; if it falls too low and the goal is missed, you’re out (you get one last chance per game). At the end of the season, click “New season” in the League to continue the adventure.',
  ],
  [
    'gal',
    'The Gallery',
    'This is your trophy cabinet! Club and player titles, achievements, kit decorations, balls… Everything you\'ve won shines gold, and what\'s still to be earned is padlocked, with the condition to get it. Tap a counter at the top of the page to jump straight to the right section. And in the Hall of Fame, your greatest players stay forever: retired number, statue in front of the stadium…',
  ],
  [
    'tcg',
    'Galactik Cards',
    'And here\'s my little treat: Galactik Cards, the collectible card game! Each of your club\'s matches earns you a booster (The Victory, The Match or The Lose) to open here. You can also buy The Myths with your budget, and The Legends awaits you at the end of each season. First choose your starter deck, then take on the AI in duels: 3 cards face down per turn, attack against defence, first to 3 goals wins. Collect the rarities, build your decks, and aim for the Legend cards: achievements, Collector… and even some feats in matches! The “Rules” button? That\'s me again, explaining everything.',
  ],
  [
    'set',
    'Settings',
    'A quick detour through the Settings! You can change the language (French or English), adjust the music (volume, order or shuffle, tracks for menus or matches) and choose your notifications, such as Brenn’s match reports. When the game starts, the first track is always the anthem, “Galactik Football Anthem”! Volumes go from 0 to 100% and go back to 20% each time the game starts.',
  ],
  [
    'tuto',
    'Need help?',
    'There, you know the essentials! The Help tab contains a full tutorial, and you can restart this tour whenever you like. The game saves automatically in your browser, but export a save from time to time to keep it or pick it up on another device. Like creating things? The mod editor, on the start screen, lets you build your own teams and move them from one device to another with a simple file. Have a good match, manager! And if you play on PC, the game is also available as a Windows application, downloadable from the Releases of its GitHub repository.',
  ],
];
// Étapes réellement proposées (sans le jeu de cartes s'il n'est pas activé dans la partie).
const TOURL = () => TOUR.filter((s) => s[0] != 'tcg' || (typeof tcgOn == 'function' && S && tcgOn()));
// Passe à une étape de la visite guidée.
function tourGo(i) {
  if (i >= TOURL().length) {
    tourEnd();
    return;
  }
  V.tour = i;
  V.tab = TOURL()[i][0];
  // Retire les notifications en cours : elles masqueraient l'encadré de la visite.
  NQ.length = 0;
  document.querySelectorAll('.mtoast').forEach((e) => e.classList.remove('on'));
  render();
}
// Termine la visite guidée.
function tourEnd() {
  V.tour = null;
  try {
    localStorage.setItem('gmtour', '1');
  } catch (e) {}
  V.tab = 'ov';
  render();
}
// Encadré de la visite guidée.
function tourBox() {
  const i = V.tour;
  if (i == null) return '';
  const L = TOURL(),
    t = L[i][1],
    x = L[i][2].replace('{N}', L.length);
  return `<div class="tourg"></div><div class="card tourb"><div class="tourh"><div class="toura"><svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#3a1a6a"/><circle cx="50" cy="42" r="20" fill="#d9a066"/><path d="M26 48l-10-22 18 8 6-20 14 14 14-14 6 20 18-8-10 22z" fill="#9a9aa4"/><path d="M10 100c4-26 20-36 40-36s36 10 40 36z" fill="#4b2d6e"/></svg><img src="img/clamp.jpg" alt="Clamp" onerror="this.remove()"></div><div class="tourn"><b>Clamp</b><span class="mu">Your guide · step ${i + 1}/${L.length}</span></div></div><div class="tourt"><b>${t}</b><div style="margin:4px 0 8px">${x}</div></div><div class="ctl">${i ? `<button onclick="tourGo(${i - 1})" aria-label="Previous step">← <span class="tl2">Previous</span></button>` : ''}<button class="p" onclick="tourGo(${i + 1})">${i == L.length - 1 ? 'Finish' : 'Next →'}</button><button onclick="tourEnd()">Skip<span class="tl2"> the tour</span></button></div></div>`;
}
// Carte joueur TOUJOURS en mode « carte » (même si l'affichage est en liste).
function pcC(...a) {
  const o = V.vw;
  V.vw = 'c';
  try {
    return pc(...a);
  } finally {
    V.vw = o;
  }
}
// Jauge d'expérience d'un joueur de votre équipe : à 100 %, il gagne un niveau.
function xpB(p, c) {
  try {
    if (!S || !me().sq.includes(p)) return '';
    const mx = p.o >= ptCap(p),
      v = mx ? 100 : Math.max(0, Math.min(100, Math.round(p.xp || 0)));
    return `<div class="pxp${c ? ' ' + c : ''}${mx ? ' mx' : ''}" title="${mx ? (p.o >= 95 ? 'Maximum level reached' : 'Potential reached: no further progress possible') : 'Experience: ' + v + '% to the next level'}"><i style="width:${v}%"></i></div>`;
  } catch (e) {
    return '';
  }
}
// Carte d'un joueur (ou ligne si le mode « liste » est actif).
function pc(p, cls, onclk, extra) {
  if (V.vw == 'l') return prow(p, cls, onclk, extra);
  const col = p.p == 'GK' ? '#e0a526' : p.p == 'DEF' ? '#3b8fe8' : p.p == 'MID' ? '#2fb36b' : '#e5484d';
  const kd =
      onclk[0] == 'm'
        ? onclk[5] == 'b'
          ? 'mk'
          : onclk[5] == 'l'
            ? 'lo'
            : 'sq'
        : onclk.startsWith("nk('rc'")
          ? 'mk'
          : onclk.startsWith("nk('cv'")
            ? 'nv'
            : onclk.startsWith('prn(')
              ? 'ml'
              : onclk.startsWith('pr')
              ? 'ed'
              : 'sq',
    ix = onclk.split(',').pop().replace(/\D/g, '');
  return `<div class="pc ${cls}${p.pr ? ' prs' : p.c ? ' chr' : ''}" onclick="${onclk}" style="border-top:4px solid ${col};position:relative${phBg(p)}"><span class="pci" role="button" aria-label="View profile" title="View the player's profile" onclick="event.stopPropagation();prof('${kd}',${ix})">i</span><div class="o">${p.o}</div>${capB(p)}<div class="ps" style="color:${col}">${p.p}${p.c ? ' ★' : fp(p)}</div><div class="pn${p.pr ? ' prn' : p.c ? ' chn' : ''}">${p.n
    .split(' ')
    .map((w, i, a) => (i < a.length - 1 ? w[0] + '.' : w))
    .join(
      ' ',
    )}</div><div class="gp">${gg(p.e, { size: 33, fs: 32, c: '#2fd0c5', tt: 'Stamina' })}${gg(p.f, { size: 33, fs: 32, c: '#b78bff', tt: 'Flux' })}</div><div class="mu">⚽${p.g}${p.nz ? ' 🤢' : ''}${p.inj ? ' 🩹' + p.inj : ''}${p.sus ? ' · susp. ' + p.sus : ''}${p.ln ? ' 🔁' + p.ln.left : ''}</div>${xpB(p)}${extra || ''}</div>`;
}

// Achat/prêt/option sur un joueur : premier clic = confirmer, deuxième = valider.
function mk2(a, i) {
  const k = a + i;
  if (a == 'b' || V.mk == k || !ST.cf) {
    V.mk = null;
    a == 'b' ? ofOpenN((S.mkt[i] || {}).n) : a == 'l' ? borrow(i) : takeS(i);
  } else {
    V.mk = k;
    render();
  }
}
// Les neuf attributs d'un joueur (Vitesse, Finition…) et la table des salaires.
const AT = [
    'Speed',
    'Finishing',
    'Dribbling',
    'Passing',
    'Vision',
    'Tackling',
    'Physique',
    'Determination',
    'Stamina',
  ],
  // Profil de chaque poste : bonus/malus par attribut (même ordre que AT). Plus l'écart est grand, plus
  // le poste est marqué : un défenseur excelle en Tacle/Physique, un milieu en Passe/Vision/Endurance,
  // un attaquant en Finition/Vitesse/Dribble. (Pour un GK, « Finition » est affiché comme « Réflexes ».)
  WT = {
    GK: [-4, 6, -7, -3, 1, -8, 2, 2, 0],
    DEF: [-1, -8, -5, -3, -2, 6, 5, 2, 1],
    MID: [0, -4, 2, 6, 6, -3, -1, 1, 3],
    ATT: [5, 7, 4, -3, -1, -8, 0, 1, 0],
  },
  sal = (p) => p.sw || Math.max(2, Math.round((p.o * p.o) / 300));
// Calcule les attributs détaillés d'un joueur à partir de son nom (valeurs stables).
function attrs(p) {
  let h = 0;
  for (const c of p.n) h = (h * 31 + c.charCodeAt(0)) % 9973;
  const pir = fluK(p) == 'none'; // compensation Pirates : plus physiques, endurants et déterminés
  return AT.map((a, i) => {
    h = (h * 37 + 17) % 9973;
    return Math.max(
      3,
      Math.min(20, Math.round(p.o / 5 + (WT[p.p] || WT.MID)[i] * 0.65 + Math.round(((h % 7) - 3) * 0.75) + ((p.ab || {})[i] || 0) + (pir && i >= 6 ? 2 : 0))),
    );
  });
}
// INFLUENCE DES ATTRIBUTS SUR LE JEU. La note générale compte déjà dans la force de l'équipe ; les attributs
// ajoutent l'écart propre au joueur (« atDev » = attribut réel moins ce que sa note laisse attendre pour son
// poste). Un joueur qui s'est entraîné sur un axe, ou naturellement doué dans un domaine, joue donc différemment.
//   Finition / Réflexes : réussite des tirs, arrêts du gardien · Passe, Vision : milieu et occasions créées
//   Tacle, Physique : défense (et moins de blessures) · Vitesse, Dribble : attaque · Détermination : fin de match.
function atDev(p) {
  const at = attrs(p),
    W = WT[p.p] || WT.MID,
    b = p.o / 5;
  return at.map((v, i) => v - (b + W[i] * 0.65));
}
const atCl = (v, m) => Math.max(-m, Math.min(m, v));
// Effets d'équipe des attributs des 7 titulaires (calculés à chaque tranche de match).
function atFx(t) {
  const s = slots(t.form),
    L = t.lu.map((li, k) => [t.sq[li], s[k]]).filter(([p]) => p),
    G = (g) => L.filter(([, x]) => x == g).map(([p]) => atDev(p)),
    av = (A, f) => (A.length ? A.reduce((z, d) => z + f(d), 0) / A.length : 0),
    M = G('MID'),
    D = G('DEF'),
    A = G('ATT'),
    all = L.map(([p]) => atDev(p));
  return {
    m: atCl(0.8 * av(M, (d) => (d[3] + d[4]) / 2), 2.5),
    d: atCl(0.8 * av(D, (d) => d[5] * 0.7 + d[6] * 0.3), 2.5),
    a: atCl(0.8 * av(A, (d) => (d[0] + d[2]) / 2), 2.5),
    c: atCl(0.004 * av(M.concat(A), (d) => d[4]), 0.015),
    det: av(all, (d) => d[7]),
  };
}
// Complète la fiche d'un joueur (âge, contrat, potentiel) s'il manque des champs.
function ensure(p) {
  if (fluK(p) == 'none') p.f = 0; // les Pirates n'ont pas de Fluide
  if (p.age == null) {
    let h = 0;
    for (const c of p.n) h = (h * 17 + c.charCodeAt(0)) % 997;
    p.age = 18 + (h % 16);
    p.ct = 1 + (h % 4);
    p.mp = p.mp || 0;
  }
  if (p.ct == null) p.ct = 3;
  if (p.pt == null) {
    const v = potOf(p);
    if (v) {
      p.pt = v;
      p.pd = 1;
    }
  }
}
// ÂGE LIMITE du potentiel : jusqu'à cet âge, un joueur peut encore progresser jusqu'à son potentiel.
const PTA = 29;
// Potentiel d'un joueur (note qu'il peut atteindre). S'il n'en a pas, il est déduit de son nom et de son âge :
// plus il est jeune, plus la marge est grande ; au-delà de PTA ans, plus de marge.
function potOf(p) {
  if (p.pt != null) return p.pt;
  let h = 0;
  for (const c of p.n) h = (h * 17 + c.charCodeAt(0)) % 997;
  const a = p.age ?? 18 + (h % 16);
  if (a > PTA || p.o >= 95) return 0;
  const g = Math.max(1, Math.round((30 - a) * 0.85 + ((h * 7 + 3) % 8) - 1.5));
  return Math.min(96, p.o + g);
}
// Note maximale qu'un joueur peut encore atteindre par l'entraînement.
const ptCap = (p) => (p.pt && p.age <= PTA ? Math.min(95, p.pt) : p.o);
// Ouvre la fiche détaillée d'un joueur.
function prof(k, i) {
  V.pf = { k, i };
  V.pn = '';
  render();
}
// Prolonge le contrat d'un joueur.
function renew(i, y) {
  const p = me().sq[i];
  ensure(p);
  const c = sal(p) * y * 8;
  if (p.rn || p.ct + y > 5 || S.cash < c) return;
  p.rn = 1;
  if (Math.random() < Math.max(0.2, Math.min(0.95, 0.45 + S.conf / 150 - p.o / 200))) {
    tx('Contracts', -c);
    p.ct += y;
    V.pn = '✅ ' + p.n + ' extends by ' + y + ' year' + (y > 1 ? 's' : '') + '.';
  } else V.pn = '❌ ' + p.n + ' refuses to extend.';
  save();
  render();
}
// Vieillissement : un joueur jeune progresse, un joueur âgé baisse.
function ageUp(p) {
  const a = p.age,
    cap = p.pt && a <= PTA ? Math.max(p.pt, p.o) : 95;
  if (p.pt && p.o < p.pt && a <= PTA)
    p.o = Math.min(p.pt, p.o + 1 + (a <= 22 && Math.random() < 0.4 ? 1 : 0));
  if (a < 30 && !(p.pt && a <= PTA)) {
    if (Math.random() < Math.min(0.6, 0.2 + (a - 18) * 0.04)) p.o = Math.min(cap, p.o + 1);
  } else if (a > 30 && Math.random() < Math.min(0.25, 0.08 + (a - 31) * 0.02)) p.o = Math.max(40, p.o - 1);
}
// Fin de saison : les contrats baissent d'un an ; les joueurs sans contrat partent.
function contracts() {
  S.teams.forEach((t, ti) => {
    t.sq.forEach((p) => {
      ensure(p);
      p.ct--;
      p.rn = 0;
      p.rq = 0;
      p.age++;
      ageUp(p);
    });
    try {
      rtTeam(t, ti);
    } catch (e) {}
    if (ti != S.t) {
      t.sq.forEach((p) => {
        if (p.ct <= 0) p.ct = 1 + ((Math.random() * 3) | 0);
      });
      return;
    }
    const keep = t.sq.filter((p) => p.ct > 0);
    if (keep.length < 11)
      t.sq
        .filter((p) => p.ct <= 0)
        .sort((a, b) => b.o - a.o)
        .slice(0, 11 - keep.length)
        .forEach((p) => {
          p.ct = 1;
        });
    const left = t.sq.filter((p) => p.ct <= 0);
    if (left.length) {
      mail('Contracts ending', left.map((p) => p.n).join(', ') + ' leave(s) the club: contract ended.');
      left.forEach((p) => rmP(t, p));
    }
    const last = t.sq.filter((p) => p.ct == 1);
    if (last.length)
      mail(
        'Contracts to renew',
        'Last year of contract: ' +
          last.map((p) => p.n).join(', ') +
          '. Open their profile (ⓘ) to negotiate.',
      );
  });
}
// Filtre et tri de la liste de joueurs (poste, origine, niveau, nom).
function fl(a) {
  const f = V.fl || { p: '', q: '', s: 'o' };
  return a
    .filter(
      ([p]) =>
        (!f.p || p.p == f.p) &&
        (!f.o || planet(p.og || '') == f.o) &&
        (!f.c || !S || compat(p, me().name) >= f.c) &&
        (!f.q || p.n.toLowerCase().includes(f.q.toLowerCase())),
    )
    .sort((x, y) =>
      f.s == 'n'
        ? x[0].n.localeCompare(y[0].n)
        : f.s == 'c' && S
          ? compat(y[0], me().name) - compat(x[0], me().name)
          : f.s == 'e'
            ? (y[0].e ?? 100) - (x[0].e ?? 100)
            : y[0].o - x[0].o,
    );
}
// Barre de filtres au-dessus des listes de joueurs.
function fbar() {
  const f = V.fl || (V.fl = { p: '', q: '', s: 'o' });
  return `<div class="ctl" style="margin:6px 0"><select onchange="V.fl.p=this.value;render()">${['', 'GK', 'DEF', 'MID', 'ATT'].map((x) => `<option value="${x}" ${f.p == x ? 'selected' : ''}>${x || 'All positions'}</option>`).join('')}</select><select onchange="V.fl.o=this.value;render()"><option value="">All origins</option>${TN.map(
    (n) => n[0],
  )
    .sort((x, y) => x.localeCompare(y))
    .map((x) => `<option value="${x}" ${f.o == x ? 'selected' : ''}>${x}</option>`)
    .join('')}</select><select onchange="V.fl.s=this.value;render()">${[
    ['o', 'Rating'],
    ['n', 'Name'],
    ['e', 'Energy'],
    ['c', 'Compatibility'],
  ]
    .map(([k, l]) => `<option value="${k}" ${f.s == k ? 'selected' : ''}>Sort: ${l}</option>`)
    .join('')}</select><select onchange="V.fl.c=+this.value;render()">${[
    [0, 'Compat.: all'],
    [30, 'Flux ≥ 30%'],
    [50, 'Flux ≥ 50%'],
    [70, 'Flux ≥ 70%'],
  ]
    .map(([k, l]) => `<option value="${k}" ${(f.c || 0) == k ? 'selected' : ''}>${l}</option>`)
    .join(
      '',
    )}</select><input placeholder="Name" value="${f.q}" oninput="V.fl.q=this.value" onchange="render()" style="width:110px"></div>`;
}
// Bouton « Cartes / Liste ».
const vwBtn = () =>
  `<button onclick="vw()" style="padding:2px 8px">${V.vw == 'l' ? '▦ Cards' : '☰ List'}</button>`;
// Bascule entre l'affichage en cartes et en liste (mémorisé).
function vw() {
  V.vw = V.vw == 'l' ? 'c' : 'l';
  try {
    localStorage.setItem('gmvw', V.vw);
  } catch (e) {}
  render();
}
// Ligne d'un joueur pour le mode liste.
function prow(p, cls, onclk, extra) {
  const kd =
      onclk[0] == 'm'
        ? onclk[5] == 'b'
          ? 'mk'
          : onclk[5] == 'l'
            ? 'lo'
            : 'sq'
        : onclk.startsWith("nk('rc'")
          ? 'mk'
          : onclk.startsWith("nk('cv'")
            ? 'nv'
            : onclk.startsWith('pr')
              ? 'ed'
              : 'sq',
    ix = onclk.split(',').pop().replace(/\D/g, '');
  return `<div class="row ${cls}${p.pr ? ' prs' : p.c ? ' chr' : ''}" onclick="${onclk}" style="cursor:pointer"><span class="pos">${p.p}</span><span class="nm">${p.c ? '★ ' : ''}<span class="${p.pr ? 'prn' : p.c ? 'chn' : ''}">${p.n}</span>${fp(p)}${p.nz ? ' 🤢' : ''}${p.inj ? ' 🩹' + p.inj : ''}${p.sus ? ' · susp. ' + p.sus : ''}${p.ln ? ' 🔁' + p.ln.left : ''}</span><span class="mu">⚽${p.g || 0}</span><span class="gp gpl">${gg(p.e ?? 100, { size: 30, fs: 32, c: '#2fd0c5', tt: 'Stamina' })}${gg(p.f, { size: 30, fs: 32, c: '#b78bff', tt: 'Flux' })}</span>${xpB(p, 'l')}<b>${p.o}</b>${extra || ''}<span onclick="event.stopPropagation();prof('${kd}',${ix})">ⓘ</span></div>`;
}
// Encadré « Statistiques » du match (possession, passes, tirs…).
function statsBox(M) {
  return statsBox0(M) + anaBox(M) + ratBox(M);
}
// Couleur d'une note de match (de rouge à vert).
const rtCol = (v) => (v >= 8 ? '#2fb36b' : v >= 7 ? '#62c14a' : v >= 6 ? '#e0a526' : v >= 5 ? '#e8743b' : '#e5484d');
// Encadré « Notes des joueurs » affiché à la fin du match (notes sur 10, homme du match mis en avant).
function ratBox(M) {
  try {
    if (!M.done || !M.rt) return '';
    const col = (s) => {
      const L = M.rt[s].slice().sort((a, b) => b[2] - a[2]),
        av = L.length ? L.reduce((x, y) => x + y[2], 0) / L.length : 0;
      return `<div class="rbc"><div class="rbh"><span>${M.t[s].em} <b>${M.t[s].name}</b></span><span class="rbv" style="color:${rtCol(av)}" title="Team average rating">${av.toFixed(1)}</span></div>${L.map(
        ([n, ps, r, g, a, fl]) =>
          `<div class="rbr${n == M.mmn ? ' rbm' : ''}"><span class="rbp">${ps}</span><span class="rbn">${fl ? `<svg class="ic" width="12" height="12" aria-hidden="true" style="color:${fl == 1 ? '#2fb36b' : '#e5484d'}" title="${fl == 1 ? 'Came on' : 'Substituted'}"><use href="#${fl == 1 ? 'i-up' : 'i-down'}"/></svg> ` : ''}${n == M.mmn ? '<svg class="ic" width="13" height="13" aria-hidden="true"><use href="#i-star"/></svg> ' : ''}${n}</span><span class="rbi">${g ? `<svg class="ic" width="13" height="13" aria-hidden="true"><use href="#i-ball"/></svg>${g > 1 ? '×' + g : ''}` : ''}${a ? `<svg class="ic" width="13" height="13" aria-hidden="true"><use href="#i-footr"/></svg>${a > 1 ? '×' + a : ''}` : ''}</span><b class="rbt" style="background:${rtCol(r)}">${r.toFixed(1)}</b></div>`,
      ).join('')}</div>`;
    };
    return `<div class="card rbb"><b>Player ratings</b>${hp('rtn')}${M.mmn ? `<div class="mu" style="margin:2px 0 6px">Player of the match: <b>${M.mmn}</b></div>` : ''}<div class="rbg">${col(0)}${col(1)}</div></div>`;
  } catch (e) {
    return '';
  }
}
// Encadré des statistiques de base du match.
function statsBox0(M) {
  const s = M.vst || M.st,
    P = s.poss[0] + s.poss[1] || 1,
    r = (l, a, b, pc) =>
      `<div style="display:flex;align-items:center;gap:6px;font-size:12px;padding:2px 0"><b style="width:34px;text-align:right">${a}${pc ? '%' : ''}</b><div style="flex:1;height:6px;background:#e8743b;border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:${(a / (a + b || 1)) * 100}%;background:var(--ac)"></i></div><b style="width:34px">${b}${pc ? '%' : ''}</b><span class="mu" style="width:70px">${l}</span></div>`,
    p0 = Math.round((s.poss[0] / P) * 100);
  return `<div class="card" style="margin-top:8px"><b>Statistics</b>${r('Possession', p0, 100 - p0, 1)}${r('Passes', s.pas[0], s.pas[1])}${s.pa && s.pa[0][1] + s.pa[1][1] ? r('Success rate', Math.round((s.pa[0][0] / (s.pa[0][1] || 1)) * 100), Math.round((s.pa[1][0] / (s.pa[1][1] || 1)) * 100), 1) : ''}${r('Shots', s.tir[0], s.tir[1])}${r('On target', s.cad[0], s.cad[1])}${r('Fouls', s.fau[0], s.fau[1])}</div>`;
}
V.ln = V.ln || { m: 12, o: 0 };
// Frais d'un prêt (selon la valeur du joueur et la durée).
const lfee = (p, m) => Math.round(price(p) * 0.012 * m),
  lopt = (p) => Math.round(price(p) * 1.2);
// Joueur d'un autre club proposé en prêt.
function lop(i) {
  const o = (S.lo || [])[i];
  if (o && o[0] == -1) return S.mkl && S.mkl.p && S.mkl.st == 'shown' ? S.mkl.p : null; // contenu caché
  return o && S.teams[o[0]] ? S.teams[o[0]].sq.find((p) => p.n == o[1]) : null;
}
// Renouvelle la liste des prêts à chaque journée (avec rumeur d'Arcadia News pour les joueurs les plus forts).
function loRefresh() {
  if (!S || S.ctx == 'C') return;
  if (S.lod === S.md && S.lo) return;
  S.lo = offers();
  S.lod = S.md;
  mkLoan();
  try {
    const seen = (S.lorm = S.lorm || []),
      avg = me().sq.reduce((a, p) => a + p.o, 0) / Math.max(1, me().sq.length),
      best = S.lo
        .map((o, i) => [lop(i), o])
        .filter(([p, o]) => p && !seen.includes(p.n) && (o[0] == -1 || p.o >= Math.max(78, avg + 6)))
        .sort((a, b) => (b[1][0] == -1) - (a[1][0] == -1) || b[0].o - a[0].o)[0];
    if (best) {
      const [p, o] = best,
        cl = o[0] == -1 ? 'club not disclosed' : S.teams[o[0]].name;
      seen.push(p.n);
      if (seen.length > 40) seen.shift();
      mail('News: loan rumour', `According to our information, ${p.n} (${cl}) could be available on loan in the coming days. One to watch.`);
      if (S.mail[0] && /rumour/.test(S.mail[0].t)) S.mail[0].pl = [{ ...p }];
    }
  } catch (e) {}
}
// Contenu caché.
function mkLoan() {
  const k = S.mkl;
  if (!k || S.mk || mkU() || S.ctx == 'C' || (k.st != 'wait' && k.st != 'shown')) return;
  const inW = S.season == k.ws && S.md >= k.wm && S.md <= k.wm + 6,
    past = S.season > k.ws || (S.season == k.ws && S.md > k.wm + 6);
  if (past) {
    if (k.st == 'shown') k.st = 'missed';
    else if (k.st == 'wait') {
      k.ws = S.season + (S.md > 3 ? 1 : 0);
      k.wm = 3;
    }
    return;
  }
  if (!inW) return;
  if (!k.p) {
    const b = MKD.ro.find((x) => x[0] == MKD.b);
    if (!b) return;
    k.p = { n: b[0], p: b[1], o: b[2], e: 100, f: b[3], g: 0, og: MKD.nat, age: b[4], pr: 1 };
  }
  k.st = 'shown';
  S.lo.splice((Math.random() * (S.lo.length + 1)) | 0, 0, [-1, MKD.b]);
}
// Génère les offres de prêt des autres clubs.
function offers() {
  const r = [];
  S.teams.forEach((t, ti) => {
    if (ti == S.t) return;
    const b = t.sq.map((p, i) => [p, i]).filter(([p, i]) => !t.lu.includes(i) && !p.ln);
    if (b.length) r.push([ti, b[(Math.random() * b.length) | 0][0].n]);
  });
  return r.sort(() => Math.random() - 0.5).slice(0, 6);
}
// Liste déroulante de la durée du prêt (6, 12 ou 18 matchs).
const durSel = () =>
  `<select onchange="V.ln.m=+this.value;render()">${[6, 12, 18].map((m) => `<option value="${m}" ${V.ln.m == m ? 'selected' : ''}>${m} matches</option>`).join('')}</select><label><input type="checkbox" ${V.ln.o ? 'checked' : ''} onchange="V.ln.o=this.checked?1:0;render()"> Purchase option</label>`;
// Page des prêts.
function loanView() {
  loRefresh();
  const m = V.ln.m,
    mine = [];
  S.teams.forEach((t) =>
    t.sq.forEach((p) => {
      if (p.ln && p.ln.own == S.t && t != me())
        mine.push(
          `<div class="mu">${p.n} → ${t.name} · back in ${p.ln.left} matches${p.ln.opt ? ' · option ' + p.ln.opt : ''}</div>`,
        );
    }),
  );
  return (
    `<h2>Loans</h2>${vwBtn()}<div class="card"><div class="mu">Borrow a player from another club (fees paid in advance, wages paid by you), or loan out a substitute from his ⓘ profile.</div><div class="ctl" style="margin:6px 0">${durSel()}</div><div class="pg">` +
    fl(S.lo.map((o, i) => [lop(i), i]).filter(([p]) => p))
      .map(([p, i]) =>
        pc(
          p,
          V.mk == 'l' + i ? 'sel' : '',
          `mk2('l',${i})`,
          `${cmp(p)}<div><b>${money(lfee(p, m))}</b>${V.ln.o ? ' · opt. ' + lopt(p) : ''}${V.mk == 'l' + i ? ' · confirm?' : ''}</div>`,
        ),
      )
      .join('') +
    '</div>' +
    (mine.length ? '<h2>My loaned-out players</h2>' + mine.join('') : '') +
    '</div>'
  );
}
// Contenu caché : prêt jusqu'à la fin de la saison au plus tard, sans option d'achat.
function mkBorrow(i) {
  const k = S.mkl,
    t = me(),
    p = k && k.p;
  if (!p) return;
  const m = Math.max(1, Math.min(V.ln.m, S.fx.length - S.md)),
    f = lfee(p, m);
  if (!lgCan(t, p)) return lgToast(p);
  if (S.cash < f || sqN(t) >= 15) {
    mail('Loan not possible', 'Insufficient credits or squad full (15 players maximum).');
    return render();
  }
  tx('Loans', -f);
  tlog('lin', p, 'Club not disclosed', f);
  ensure(p);
  p.ln = { own: -1, left: m, opt: 0 };
  t.sq.push(p);
  join(p, t);
  S.lo.splice(i, 1);
  k.st = 'taken';
  k.p = null;
  S.mk = { b: S.season, pp: f, ln: 1 };
  mail('Loan accepted', p.n + ' is loaned for ' + m + ' matches. Fees: ' + money(f) + '. He will return to his club at the latest at the end of the season.');
  save();
  render();
}
// Emprunte un joueur à un autre club.
function borrow(i) {
  const o = S.lo[i],
    t = me();
  if (!o) return;
  if (o[0] == -1) return mkBorrow(i);
  const ow = S.teams[o[0]],
    k = ow.sq.findIndex((p) => p.n == o[1]);
  if (k < 0) return;
  const p = ow.sq[k],
    m = V.ln.m,
    f = lfee(p, m);
  if (!lgCan(t, p)) return lgToast(p);
  if (S.cash < f || sqN(t) >= 15) {
    mail('Loan not possible', 'Insufficient credits or squad full (15 players maximum).');
    return render();
  }
  tx('Loans', -f);
  tlog('lin', p, ow.name, f);
  ow.sq.splice(k, 1);
  autoLU(ow);
  ensure(p);
  p.ln = { own: o[0], left: m, opt: V.ln.o ? lopt(p) : 0 };
  t.sq.push(p);
  join(p, t);
  S.lo.splice(i, 1);
  mail(
    'Loan accepted',
    p.n +
      ' (' +
      ow.name +
      ') is loaned for ' +
      m +
      ' matches. Fees: ' +
      money(f) +
      '.' +
      (p.ln.opt ? ' Purchase option: ' + p.ln.opt + '.' : ''),
  );
  save();
  render();
}
// Prête un joueur à un autre club.
function lend(i) {
  const t = me(),
    p = t.sq[i],
    m = V.ln.m;
  if (!p || p.ln || t.lu.includes(i) || (!p.rv && sqN(t) <= 11)) {
    V.pn = 'Not possible: starter, already on loan, or minimum squad reached.';
    return render();
  }
  const c = S.teams.filter((x, j) => j != S.t && x.sq.length < 15 && lgCan(x, p));
  if (!c.length || Math.random() > 0.35 + p.o / 150) {
    V.pn = 'No club accepted this offer.';
    return render();
  }
  const x = c[(Math.random() * c.length) | 0],
    f = lfee(p, m);
  if (p.rv) p.rvo = 1;
  rmP(t, p);
  tx('Loans', f);
  tlog('lout', p, x.name, f);
  p.ln = { own: S.t, left: m, opt: V.ln.o ? lopt(p) : 0 };
  x.sq.push(p);
  join(p, x);
  V.pf = null;
  mail(
    'Loan completed',
    p.n +
      ' is loaned to ' +
      x.name +
      ' for ' +
      m +
      ' matches. You receive ' +
      money(f) +
      '.' +
      (p.ln.opt ? ' Purchase option: ' + p.ln.opt + '.' : ''),
  );
  save();
  render();
}
// Lève l'option d'achat d'un joueur prêté.
function optBuy(i) {
  const p = me().sq[i];
  if (!p || !p.ln || !p.ln.opt || S.cash < p.ln.opt) return;
  tx('Loans', -p.ln.opt);
  delete p.ln;
  V.pn = 'Option taken up: ' + p.n + ' is yours.';
  save();
  render();
}
// Section « Prêt » de la fiche d'un joueur.
function loanSec(p, i) {
  if (S.ctx == 'C') return '';
  const o = p.ln;
  if (o)
    return (
      `<h2>Loan</h2><div>Loaned by <b>${S.teams[o.own] ? S.teams[o.own].name : 'club not disclosed'}</b> · remaining <b>${o.left}</b> matches${o.opt ? ' · purchase option: <b>' + o.opt + '</b>' : ''}</div>` +
      (o.opt
        ? `<button ${S.cash < o.opt ? 'disabled' : ''} onclick="optBuy(${i})">Take up the option (${o.opt})</button>`
        : '')
    );
  return `<h2>Loan this player</h2><div class="ctl">${durSel()}</div><button style="margin-top:6px" onclick="lend(${i})">Offer on loan (fees: ${lfee(p, V.ln.m)})</button>`;
}
// Fait avancer les prêts à chaque match (retour des joueurs en fin de prêt).
function loans() {
  S.teams.forEach((t, ti) => {
    t.sq
      .filter((p) => p.ln)
      .forEach((p) => {
        if (--p.ln.left > 0) return;
        const was = p.ln,
          o = S.teams[was.own];
        if (was.own == -1) {
          // contenu caché : retour dans son club d'origine
          rmP(t, p);
          delete p.ln;
          if (S.mk) S.mk.back = p;
          if (ti == S.t) mail('End of loan', p.n + ' returns to his parent club.');
          return;
        }
        rmP(t, p);
        if (was.opt && was.own == S.t && ti != S.t && Math.random() < 0.35) {
          tx('Loans', was.opt);
          mail(
            'Purchase option taken up',
            t.name + ' permanently buys ' + p.n + ' for ' + money(was.opt) + '.',
          );
          delete p.ln;
          t.sq.push(p);
          autoLU(t);
          return;
        }
        delete p.ln;
        o.sq.push(p);
        join(p, o);
        if (p.rvo) {
          delete p.rvo;
          if (o === me()) p.rv = 1; // il retourne en réserve
        }
        if (t != me()) autoLU(t);
        if (o != me()) autoLU(o);
        if (was.own == S.t) mail('Back from loan', p.n + ' returns to your squad.');
        else if (ti == S.t) mail('End of loan', p.n + ' returns to ' + o.name + '.');
      });
  });
}
// PRODUITS DÉRIVÉS : [nom, revenu par niveau, coût de base]. Modifier ici pour rééquilibrer la
// boutique.
const MER = {
    ma: ['Shirts', 14, 500],
    ec: ['Scarves', 7, 300],
    mu: ['Mugs', 5, 200],
    po: ['Posters', 4, 150],
  },
  // Nombre de matchs d'une équipe sur une saison (14 équipes = 26, 21 équipes = 40...).
  seasonM = () => (S && S.ctx != 'C' && S.fx && S.fx.length ? S.fx.length : 26),
  dur = (m) => (m == seasonM() ? '1 season' : m == 2 * seasonM() ? '2 seasons' : m + ' matches'),
  spons = () => S.sps.reduce((a, s) => a + (s.left > 0 ? s.v : 0), 0),
  shop = () =>
    Math.round(Object.keys(MER).reduce((a, k) => a + S.mer[k] * MER[k][1], 0) * (0.6 + S.conf / 100));
// ENREGISTRE UNE DÉPENSE OU UN GAIN : tx(catégorie, montant). Applique la difficulté et met à jour
// l'argent et les finances.
function tx(c, a) {
  if (!a) return;
  const dd = S.df ?? 1;
  if (['TV rights', 'Ticketing', 'Win bonuses', 'Sponsors', 'Shop'].includes(c))
    a = Math.round(a * [1.2, 1, 0.85][dd]);
  if (c == 'Wages') a = Math.round(a * [0.85, 1, 1.15][dd]);
  a = Math.round(a * skM(c) * (c == 'Transfers' && a < 0 ? 1 - mgb('rc') : 1));
  S.cash += a;
  S.fn[c] = (S.fn[c] || 0) + a;
  S.tx.unshift([S.md + 1, c, a]);
  if (S.tx.length > 30) S.tx.length = 30;
}
// JOURNAL DES TRANSFERTS : k = 'in' (arrivée), 'out' (départ), 'lin' (prêt reçu), 'lout' (prêt accordé).
function tlog(k, p, o, a) {
  try {
    S.tl = S.tl || [];
    S.tl.unshift({ k, n: p.n, r: p.o, c: o, a, s: S.season, d: S.day });
    if (S.tl.length > 60) S.tl.length = 60;
  } catch (e) {}
}
// Génère les offres de sponsors disponibles.
function soffers() {
  const N = [
    'Nova Corp',
    'Technoid Inc.',
    'Comet Cola',
    'Orion Bank',
    'Zéta Motors',
    'Vega Foods',
    'Plasma Drinks',
    'Akillian Dairy',
  ].sort(() => Math.random() - 0.5);
  return [
    [10, 1.15],
    [seasonM(), 1],
    [2 * seasonM(), 0.9],
  ].map(([m, k], i) => ({
    n: N[i],
    m,
    left: m,
    v: Math.round((35 + S.st * 10 + S.conf * 0.5 + stL('a') * 5) * 0.45 * k * (0.9 + Math.random() * 0.25)),
  }));
}
// Signe un contrat de sponsor (3 maximum).
function takeS(i) {
  const o = S.so[i];
  V.mk = null;
  if (!o || S.sps.length >= 3) {
    mail('Sponsorship', 'You already have 3 sponsors.');
    return render();
  }
  S.sps.push({ ...o });
  S.so.splice(i, 1);
  mail('Sponsor signed', o.n + ' : ' + money(o.v) + ' per match for ' + dur(o.m) + '.');
  save();
  render();
}
// Améliore un produit dérivé (jusqu'au niveau 5).
function upM(k) {
  const l = S.mer[k],
    c = Math.round((1 + l * 0.5) * MER[k][2]);
  if (l >= 5 || S.cash < c) return;
  tx('Shop (investment)', -c);
  S.mer[k]++;
  save();
  render();
}
// Logos des sponsors (dessins plats, 64 x 64).
const SPL = {
  'Nova Corp': '<circle cx="32" cy="32" r="30" fill="#14193f"/><path d="M32 6l5.5 17.5L55 18l-11 14 11 14-17.5-5.5L32 58l-5.5-17.5L9 46l11-14L9 18l17.5 5.5z" fill="#ffd23f"/><circle cx="32" cy="32" r="7" fill="#14193f"/><circle cx="32" cy="32" r="3.5" fill="#ff7a4d"/>',
  'Technoid Inc.': '<rect x="2" y="2" width="60" height="60" rx="14" fill="#0e2a35"/><path d="M32 8l20 11.5v25L32 56 12 44.5v-25z" fill="#2fd6e8"/><path d="M32 18l12 7v14l-12 7-12-7V25z" fill="#0e2a35"/><circle cx="32" cy="32" r="4.5" fill="#b6f23a"/><path d="M32 8v10M52 19.5l-9 5.5M52 44.5L43 39M32 56V46M12 44.5L21 39M12 19.5l9 5.5" stroke="#0e2a35" stroke-width="2.5"/>',
  'Comet Cola': '<circle cx="32" cy="32" r="30" fill="#e8453a"/><circle cx="32" cy="32" r="24" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/><circle cx="42" cy="24" r="8" fill="#fff"/><path d="M36 30C26 36 18 44 10 52c12-2 22-6 30-14z" fill="#fff"/><path d="M30 34c-6 4-10 8-14 12" stroke="#e8453a" stroke-width="2" stroke-linecap="round"/>',
  'Orion Bank': '<circle cx="32" cy="32" r="30" fill="#ffd23f"/><circle cx="32" cy="32" r="24" fill="#1d2a6e"/><circle cx="19" cy="40" r="4" fill="#ffd23f"/><circle cx="32" cy="32" r="4" fill="#ffd23f"/><circle cx="45" cy="24" r="4" fill="#ffd23f"/><path d="M19 40L32 32 45 24" stroke="#ffd23f" stroke-width="2.5"/><path d="M14 52h36" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>',
  'Zéta Motors': '<path d="M32 3l26 8v22c0 14-11 24-26 28C17 57 6 47 6 33V11z" fill="#ff7a4d"/><path d="M18 20h28v6L28 40h18v6H18v-6l18-14H18z" fill="#1b1030"/><path d="M10 52h44" stroke="#1b1030" stroke-width="2.5" stroke-dasharray="6 3"/>',
  'Vega Foods': '<circle cx="32" cy="32" r="30" fill="#2fb36b"/><path d="M14 44C14 24 28 14 48 14c0 20-10 34-30 34z" fill="#b6f23a"/><path d="M16 46C26 36 34 28 44 18" stroke="#1c6b43" stroke-width="2.5" stroke-linecap="round"/><path d="M26 40l-1-8M33 33l-1-8" stroke="#1c6b43" stroke-width="2" stroke-linecap="round"/>',
  'Plasma Drinks': '<circle cx="32" cy="32" r="30" fill="#2a1a6e"/><path d="M32 6C22 20 14 28 14 38a18 18 0 0036 0C50 28 42 20 32 6z" fill="#a99bff"/><path d="M35 22L24 38h8l-3 12 12-18h-8z" fill="#ffd23f"/>',
  'Akillian Dairy': '<rect x="2" y="2" width="60" height="60" rx="14" fill="#6cc9ff"/><path d="M20 10h24l4 12v32a3 3 0 01-3 3H19a3 3 0 01-3-3V22z" fill="#fff"/><path d="M20 10h24l4 12H16z" fill="#2a6ccf"/><circle cx="26" cy="38" r="5" fill="#14193f"/><circle cx="38" cy="46" r="4" fill="#14193f"/><circle cx="40" cy="34" r="3" fill="#14193f"/>',
};
const spLogo = (n, sz = 40) =>
  `<svg class="spl" viewBox="0 0 64 64" width="${sz}" height="${sz}" role="img" aria-label="Logo ${n}">${SPL[n] || `<circle cx="32" cy="32" r="30" fill="#6b6f9a"/><text x="32" y="43" text-anchor="middle" font-size="32" font-weight="800" fill="#fff">${(n || '?')[0]}</text>`}</svg>`;
// Illustrations plates de la page « Gestion du club ».
const GIL = {
  st: '<svg viewBox="0 0 120 80"><ellipse cx="60" cy="62" rx="44" ry="10" fill="#000" opacity=".25"/><path d="M14 40v14c0 8 21 14 46 14s46-6 46-14V40z" fill="#e8583a"/><path d="M14 40c0-8 21-14 46-14s46 6 46 14-21 14-46 14S14 48 14 40z" fill="#f4f1ff"/><ellipse cx="60" cy="40" rx="32" ry="9.5" fill="#cfd6ff"/><ellipse cx="60" cy="40" rx="26" ry="7" fill="#2fb36b"/><path d="M60 33v14M34 40h52" stroke="#fff" stroke-width="1.2" opacity=".7"/><circle cx="60" cy="40" r="3.2" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/></svg>',
  tk: '<svg viewBox="0 0 120 80"><g transform="rotate(-8 60 40)"><path d="M18 22h84v12a6 6 0 000 12v12H18V46a6 6 0 000-12z" fill="#ffd23f"/><rect x="26" y="28" width="68" height="24" rx="3" fill="none" stroke="#e08a1e" stroke-width="2" stroke-dasharray="4 3"/><path d="M60 22v36" stroke="#e08a1e" stroke-width="1.5" stroke-dasharray="2 3"/></g></svg>',
};
// Produits dérivés aux couleurs et au logo du club (maillot : a, b ; logo de l'équipe choisie).
function emU(em) {
  try {
    const m = /^⟦~[0-9a-f.]+⟧$/.exec(em || ''),
      k = /^⟦([a-z]{2})⟧$/.exec(em || '');
    return m ? crU(em) : k && LGB[k[1]] ? lgU(k[1]) : '';
  } catch (e) {
    return '';
  }
}
function merchIl(k) {
  const K = kitOf(me()),
    u = emU(me().em),
    lg = (x, y, w) => (u ? `<image href="${u}" x="${x}" y="${y}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet"/>` : ''),
    ol = 'stroke="#0a0c22" stroke-width="1.6" stroke-linejoin="round"';
  return {
    ma: `<svg viewBox="0 0 120 80"><ellipse cx="60" cy="75" rx="30" ry="3.5" fill="#0a0c22" opacity=".18"/><path d="M36 8l14 4c3 5 17 5 20 0l14-4 18 14-9 10-8-5v42H35V27l-8 5-9-10z" fill="${K.a}" ${ol}/><path d="M18 22l9 10 8-5V19zM102 22l-9 10-8-5V19z" fill="${K.b}" ${ol}/><path d="M50 12c3 5 17 5 20 0" fill="none" stroke="${K.b}" stroke-width="3.5" stroke-linecap="round"/>${lg(48, 24, 24)}</svg>`,
    ec: `<svg viewBox="0 0 120 80"><ellipse cx="60" cy="74" rx="38" ry="3.5" fill="#0a0c22" opacity=".18"/><path d="M14 22c10-8 24-10 46-4 22-6 36-4 46 4l-6 14c-8-7-22-8-40-2-18-6-32-5-40 2z" fill="${K.a}" ${ol}/><path d="M26 20l-4 14M42 18l-3 14M78 18l3 14M94 20l4 14" stroke="${K.b}" stroke-width="5"/><path d="M20 36l-6 28h18l4-30zM100 36l6 28H88l-4-30z" fill="${K.a}" ${ol}/><path d="M18 46h14M16 54h16M88 46h14M88 54h16" stroke="${K.b}" stroke-width="4"/><path d="M16 64l-1 7M21 64l-1 7M26 64l-1 7M31 64l-1 7M89 64l1 7M94 64l1 7M99 64l1 7M104 64l1 7" stroke="${K.b}" stroke-width="2" stroke-linecap="round"/>${lg(50, 12, 20)}</svg>`,
    mu: `<svg viewBox="0 0 120 80"><ellipse cx="58" cy="73" rx="28" ry="3.5" fill="#0a0c22" opacity=".18"/><path d="M82 26h6a10 10 0 010 24h-6" fill="none" stroke="${K.b}" stroke-width="6"/><path d="M34 14h48v48a8 8 0 01-8 8H42a8 8 0 01-8-8z" fill="${K.a}" ${ol}/><rect x="34" y="14" width="48" height="8" fill="${K.b}" ${ol}/>${lg(42, 28, 32)}</svg>`,
    po: `<svg viewBox="0 0 120 80"><g transform="rotate(3 60 40)"><rect x="34" y="4" width="52" height="72" rx="3" fill="${K.b}" ${ol}/><rect x="38" y="8" width="44" height="64" rx="2" fill="${K.a}"/>${lg(44, 12, 32)}<path d="M44 52h32M48 59h24M52 66h16" stroke="${K.b}" stroke-width="3.5" stroke-linecap="round"/></g></svg>`,
  }[k];
}
// Fond des images : clair si le noir figure parmi les couleurs principales du club, noir sinon.
function gBg() {
  const K = kitOf(me()),
    dk = (c) => c && c[0] == '#' && c.length == 7 && 0.299 * parseInt(c.slice(1, 3), 16) + 0.587 * parseInt(c.slice(3, 5), 16) + 0.114 * parseInt(c.slice(5, 7), 16) < 60;
  return dk(K.a) || dk(K.b) ? '#e7e9ff' : '#07080f';
}
// Une tuile de la page : illustration, bulle d'aide, titre, détail et bouton.
const gTile = (ic, hk, t, d, act) =>
  `<div class="gtl"><div class="gti" style="background:${gBg()}">${GIL[ic] || merchIl(ic)}<span class="gth">${hp(hk)}</span></div><div class="gtb"><div class="gtt"><b>${t}</b><small>${d}</small></div>${act}</div></div>`;
// Page « Gestion du club » : présentée comme une page web (stade, sponsors, boutique).
function gestView() {
  if (S.sod !== S.md || !S.so) {
    S.so = soffers();
    S.sod = S.md;
  }
  const t = me(),
    K = kitOf(t),
    u = emU(t.em),
    lum = (c) => (c && c[0] == '#' && c.length == 7 ? 0.299 * parseInt(c.slice(1, 3), 16) + 0.587 * parseInt(c.slice(3, 5), 16) + 0.114 * parseInt(c.slice(5, 7), 16) : 0),
    slug = t.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    upS_ = S.st >= STMAX || S.cash < stCost(),
    mer = (k) => Math.round((1 + S.mer[k] * 0.5) * MER[k][2]);
  return `<div class="wb"><div class="wbt"><span class="wbn">‹</span><span class="wbn">›</span><span class="wbu"><i></i>galactik.club/${slug}</span></div><div class="wbp"><div class="wbh" style="background:${K.a};color:${lum(K.a) > 150 ? '#0a0c22' : '#fff'}">${u ? `<img class="wbg" alt="" src="${u}">` : ''}<span class="wbl" style="background:${K.b};color:${lum(K.b) > 150 ? '#0a0c22' : '#fff'}">the club</span><span class="wbs">${t.name}</span><span class="wbv">${[['wb-m', 'Match'], ['wb-s', 'Sponsors'], ['wb-b', 'Shop']].map(([, l]) => `<a>${l}</a>`).join('')}</span><span class="wbk2">${money(S.cash)}</span></div><div class="wbm">
<div class="wbc" id="wb-m"><h2 class="wbk">Match</h2><div class="wbg2">${gTile('st', 'stad', `Stadium lvl ${S.st}/${STMAX} · ${stCap().toLocaleString('en-GB')} seats`, `estimated home takings: ${money(gate())}`, `<button onclick="upS()" ${upS_ ? 'disabled' : ''}>${S.st >= STMAX ? 'Max' : '+ ' + money(stCost())}</button>`)}${gTile('tk', 'tk', `Ticket price: ${S.tk}`, 'more expensive = fewer people, but more per spectator', `<span class="gtp"><button onclick="S.tk=Math.max(5,S.tk-1);save();render()" aria-label="Lower the price">−</button><button onclick="S.tk=Math.min(25,S.tk+1);save();render()" aria-label="Raise the price">+</button></span>`)}</div></div>
<div class="wbc" id="wb-s"><h2 class="wbk">Sponsors</h2><div class="wbg2 wbs1"><div class="card gsp"><div class="gsh"><b>Selected</b>${hp('spn')}<span class="mu">(${S.sps.length}/3)</span></div>${S.sps.map((s) => `<div class="gsr">${spLogo(s.n, 38)}<b>${s.n}</b><span class="mu">${money(Math.round(s.v * DVM[dvOf(me())]))}/match · ${Math.max(0, Math.min(s.left, s.m || s.left))} out of ${s.m || s.left} matches left</span></div>`).join('') || '<div class="mu">No sponsors.</div>'}</div><div class="card gsp"><div class="gsh"><b>Current offers</b><span class="mu">tap twice to sign</span></div><div class="gso">${S.so.map((o, i) => `<div class="pc ${V.mk == 'o' + i ? 'sel' : ''}" onclick="mk2('o',${i})">${spLogo(o.n, 40)}<div class="pn">${o.n}</div><div class="o">${money(Math.round(o.v * DVM[dvOf(me())]))}</div><div class="mu">per match</div><div class="mu">${dur(o.m)}</div>${V.mk == 'o' + i ? '<div class="mu">confirm?</div>' : ''}</div>`).join('')}</div></div></div></div>
<div class="wbc" id="wb-b"><h2 class="wbk">Shop <small>estimated income: ${money(shop())} per match ${hp('shp')}</small></h2><div class="wbg4">${Object.keys(MER).map((k) => gTile(k, 'shp', `${MER[k][0]} lvl ${S.mer[k]}/5`, `+${MER[k][1]} per level`, `<button onclick="upM('${k}')" ${S.mer[k] >= 5 || S.cash < mer(k) ? 'disabled' : ''}>${S.mer[k] >= 5 ? 'Max' : '+ ' + mer(k)}</button>`)).join('')}</div></div></div></div>`;
}
// Page « Finances » : trésorerie, revenus, dépenses, dernières opérations.
function finView() {
  const e = Object.entries(S.fn),
    R = e.filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]),
    D = e.filter(([, a]) => a < 0).sort((a, b) => a[1] - b[1]),
    sR = R.reduce((a, x) => a + x[1], 0),
    sD = D.reduce((a, x) => a + x[1], 0),
    hs = S.fh.concat([S.cash]),
    mx = Math.max(...hs, 1),
    mn = Math.min(...hs, 0),
    pts = hs
      .map((v, i) => `${i * (300 / Math.max(hs.length - 1, 1))},${60 - ((v - mn) / (mx - mn || 1)) * 55}`)
      .join(' '),
    rows = (L) =>
      L.map(
        ([c, a]) => `<tr><td style="text-align:left">${c}</td><td>${a > 0 ? '+' : ''}${money(a)}</td></tr>`,
      ).join('') || '<tr><td>—</td><td></td></tr>';
  return `<div class="fvw fing"><div class="card fing1"><b>Budget: ${money(S.cash)}</b>${hp('fin1')}<br><span class="mu">Season ${S.season} · Income ${money(sR)} · Expenses ${money(-sD)} · Result <b style="color:${sR + sD >= 0 ? 'var(--ok)' : '#d33'}">${sR + sD >= 0 ? '+' : ''}${money(sR + sD)}</b></span><svg viewBox="0 0 300 64" preserveAspectRatio="none" style="width:100%;height:90px;margin-top:8px"><polyline fill="none" stroke="var(--ac)" stroke-width="2" vector-effect="non-scaling-stroke" points="${pts}"/></svg></div><div class="card"><b>Income</b><table>${rows(R)}</table></div><div class="card"><b>Expenses</b><table>${rows(D)}</table></div><div class="card fing3"><b>Latest transactions</b>${
    S.tx
      .slice(0, 12)
      .map(
        ([d, c, a]) =>
          `<div class="row"><span class="mu" style="width:34px">MD${d}</span><span class="nm">${c}</span><b style="color:${a > 0 ? 'var(--ok)' : '#d33'}">${a > 0 ? '+' : ''}${money(a)}</b></div>`,
      )
      .join('') || '<div class="mu">No transactions.</div>'
  }</div></div>`;
}

// ======================================================================
// SAUVEGARDES : EMPLACEMENTS, SAUVEGARDE AUTOMATIQUE, EXPORT / IMPORT
// ======================================================================
// Noms des emplacements de sauvegarde : le premier est la sauvegarde automatique.
const SL = ['gmauto', 'gms1', 'gms2', 'gms3', 'gms4', 'gms5'];
// Enregistre la partie dans un emplacement (avec un petit résumé : équipe, saison, journée,
// argent).
function slotSave(k) {
  try {
    if (!S) return false;
    localStorage.setItem(k, ser());
    localStorage.setItem(
      k + 'm',
      JSON.stringify({
        dv: DV,
        gv: GV,
        t: me().name,
        sn: S.season,
        md: S.md,
        c: S.cash,
        dt: new Date().toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }),
      }),
    );
    return true;
  } catch (e) {
    return false;
  }
}
// Lit le résumé d'un emplacement.
function slotMeta(k) {
  try {
    return JSON.parse(localStorage.getItem(k + 'm'));
  } catch (e) {
    return null;
  }
}
// Mémoire de la dernière sauvegarde automatique (évite d'enregistrer si rien n'a changé).
const AS = { last: '', t: 0 };
// SAUVEGARDE AUTOMATIQUE INTELLIGENTE : n'enregistre que si la partie a changé, jamais pendant un
// match, et affiche un message (réglable).
function autosave(why) {
  try {
    if (!ST.as || !S) return;
    if (typeof V != 'undefined' && V.m && !V.m.done) return;
    const q = why == 'quiet',
      d = ser();
    if (d === AS.last) return;
    if (!q && Date.now() - AS.t < 15000 && why == 'tick') return;
    if (!slotSave('gmauto')) return;
    AS.last = d;
    AS.t = Date.now();
    if (!q && ST.nta !== 0)
      ntf({
        i: 'save',
        l: 'Autosave',
        t: 'Game saved',
        s: why == 'tick' ? 'Regular saving of your progress.' : 'Your progress is safe.',
        tp: 'a',
        d: 2600,
      });
  } catch (e) {}
}
setInterval(() => autosave('tick'), 180000);
addEventListener('pagehide', () => autosave('quiet'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autosave('quiet');
});
// Actions sur un emplacement : sauvegarder, charger, supprimer.
function slotAct(a, i) {
  const k = SL[i];
  if (a == 's') {
    if (V.sc == 's' + i || !slotMeta(k)) {
      V.sc = null;
      V.sn = slotSave(k) ? 'Game saved.' : 'Save not possible (storage full).';
    } else V.sc = 's' + i;
  } else if (a == 'l') {
    const old = S;
    try {
      S = hyd(JSON.parse(localStorage.getItem(k)));
      mkSync();
      useT();
      natSyncAll();
      if (!S.teams.every((t) => FX[t.name])) throw 0;
      V.m = null;
      V.tab = 'ov';
      V.tour = null;
      V.sv = 0;
      V.menu = 0;
      V.pf = null;
      V.sn = '';
      save();
    } catch (e) {
      S = old;
      V.sn =
        e && e.newer
          ? 'This save comes from a newer version of the game: it cannot be loaded here.'
          : e && e.old
          ? 'This save predates the new League with divisions: it can no longer be loaded. Start a new career.'
          : 'Loading not possible (save from another mod or corrupted).';
    }
  } else if (a == 'd') {
    if (V.sc == 'd' + i) {
      try {
        localStorage.removeItem(k);
        localStorage.removeItem(k + 'm');
      } catch (e) {}
      V.sc = null;
    } else V.sc = 'd' + i;
  }
  render();
}
// Télécharge un fichier de sauvegarde.
function svFile(name, txt) {
  const d = window.claude && window.claude.use ? window.claude.use('downloads') : null;
  return Promise.resolve(d)
    .then((x) => (x ? x.save({ filename: name, data: txt }) : Promise.reject({ code: 'unavailable' })))
    .then(() => 1)
    .catch((e) => {
      if (e && e.code == 'declined') return 0;
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return 1;
      } catch (_) {
        return -1;
      }
    });
}
// Exporte une sauvegarde dans un fichier.
function svExp(i) {
  let raw, m;
  try {
    if (i < 0) {
      if (!S) return;
      raw = ser();
      m = {
        dv: DV,
        gv: GV,
        t: me().name,
        sn: S.season,
        md: S.md,
        c: S.cash,
        dt: new Date().toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }),
      };
    } else {
      raw = localStorage.getItem(SL[i]);
      m = slotMeta(SL[i]);
    }
    if (!raw) throw 0;
    let mod = null;
    try {
      mod = localStorage.getItem('gmmod');
    } catch (e) {}
    const nm = 'GFM-' + String(m.t || 'partie').replace(/[^a-z0-9]+/gi, '-') + '-saison' + m.sn + '.json';
    svFile(nm, JSON.stringify({ gfm: 1, ver: GV, meta: m, save: raw, mod: mod })).then((r) => {
      V.sn =
        r == 1
          ? 'Save file ready: keep it to reload the game on another device.'
          : r == 0
            ? 'Export cancelled.'
            : 'Export not possible in this browser.';
      render();
    });
  } catch (e) {
    V.sn = 'Export not possible: save not found.';
    render();
  }
}
// SÉCURITÉ : nettoie une sauvegarde importée depuis un fichier (qui a pu être modifiée par quelqu'un d'autre).
// Chaque texte perd les balises HTML et les caractères qui permettraient d'injecter du code dans la page
// (guillemets, antislash, accent grave, entités &…;). Seule l'image d'avatar des mails, au format exact
// du jeu, est gardée. Les champs qui sont des nombres dans le jeu (argent, saison…) redeviennent des nombres.
const GFS_NUM = new Set(["_og", "ab", "ach", "age", "ar", "ast", "atr", "ax", "bl_cc", "bl_win", "bu", "capT", "cash", "coll", "conf", "cp", "cpt", "cro", "cs", "ct", "cur", "day", "df", "dir", "dl", "done", "drb", "dt", "dtr", "dv", "dw", "ec", "eng", "evg", "fa", "fee", "fk", "fn", "fx", "ga", "gf", "gk", "hc", "hm", "hmn", "inj", "l", "lastY", "lgs", "lmm", "lod", "lsn", "lu", "m", "ma", "md", "me", "mer", "mm", "mo", "mp", "mu", "nj", "no", "npN", "num", "obj", "on", "ot", "pa", "pat", "pd", "pf", "pl", "pmd", "po", "pr", "prev", "pt", "pts", "rare", "rkh", "rn", "rq", "rs", "sc", "se", "season", "sh", "sk", "sn", "staff", "star", "stock", "sty", "ti", "tk", "tmp", "tp", "u", "uk", "w", "wid", "wm", "ws", "wst", "xp", "ys", "yt", "z"]),
  GFS_IMG = /^<img class="[\w -]{1,40}" src="img\/[\w.\/-]{1,80}" alt="[^"<>&\\`'$]{0,60}">$/;
let GFS_N = 0;
function gfsTx(v) {
  if (GFS_IMG.test(v)) return v;
  const o = v
    .replace(/<[^>]*>?/g, '')
    .replace(/[<>\\`]/g, '')
    .replace(/"/g, '”')
    .replace(/'/g, '’')
    .replace(/&/g, '＆')
    .replace(/\$\{/g, '$ {')
    .slice(0, 5000);
  if (o != v) GFS_N++;
  return o;
}
function gfSafe(v, k, d) {
  if ((d || 0) > 40) return null;
  if (typeof v == 'string') {
    // Lettres accentuées acceptées : « mm » sert aussi au nom de l'homme du match (« Kyr Ténébrion »).
    if (k && GFS_NUM.has(k) && !/^[\p{L}\p{N}\s.,:’%-]*$/u.test(v)) {
      GFS_N++;
      return +v.replace(/[^\d.-]/g, '') || 0;
    }
    return gfsTx(v);
  }
  if (typeof v == 'number') return Number.isFinite(v) ? v : 0;
  if (v === null || typeof v == 'boolean') return v;
  if (Array.isArray(v)) return v.slice(0, 20000).map((x) => gfSafe(x, k, (d || 0) + 1));
  if (typeof v == 'object') {
    const o = {};
    Object.keys(v)
      .slice(0, 5000)
      .forEach((x) => {
        const c = gfsTx(x);
        if (c == '__proto__' || c == 'constructor' || c == 'prototype') return void GFS_N++;
        o[c] = gfSafe(v[x], c, (d || 0) + 1);
      });
    return o;
  }
  return null;
}
// Importe une sauvegarde depuis un fichier.
function svImp(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  // Taille et type du fichier : une sauvegarde fait moins de 8 Mo et se termine par .json.
  if (f.size > 8e6 || !/\.json$/i.test(f.name || '')) {
    V.sn = f.size > 8e6 ? 'File rejected: too large for a save (8 MB maximum).' : 'File rejected: choose a .json save file.';
    render();
    return;
  }
  const i = V.isl || 1,
    r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || d.gfm !== 1 || typeof d.save != 'string') throw 0;
      GFS_N = 0;
      const t = gfSafe(JSON.parse(d.save));
      if (!t || !Array.isArray(t.teams)) throw 0;
      if ((t.dv || 0) > DV) {
        V.sn =
          'This file was created with a newer version of the game: it cannot be imported here.';
        render();
        return;
      }
      const m = d.meta || {
        t: 'Game imported',
        sn: t.season || 1,
        md: t.md || 0,
        c: t.cash || 0,
        dt: new Date().toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }),
      };
      localStorage.setItem(SL[i], JSON.stringify(t));
      localStorage.setItem(SL[i] + 'm', JSON.stringify(gfSafe(m)));
      let x = '';
      try {
        const md = d.mod && typeof d.mod == 'string' ? JSON.parse(d.mod) : null,
          mt = md && Array.isArray(md.teams) ? md.teams.map((x) => fmClean(x)).filter(Boolean).slice(0, 60) : [];
        if (mt.length && !localStorage.getItem('gmmod')) {
          mt.forEach((x) => delete x._f);
          localStorage.setItem('gmmod', JSON.stringify({ teams: mt }));
          x = ' Custom mods included: reload the page to apply them.';
        }
      } catch (e) {}
      V.sn = 'Game imported into slot ' + i + '. Press “Load”.' + x + (GFS_N ? ' Security: ' + GFS_N + ' suspicious item' + (GFS_N > 1 ? 's' : '') + ' removed from the file.' : '');
      if (GFS_N) console.warn('[GFM sécurité] Sauvegarde importée : ' + GFS_N + ' élément(s) suspect(s) neutralisé(s).');
    } catch (e) {
      V.sn = 'Invalid file: this is not a GFM save.';
    }
    render();
  };
  r.onerror = () => {
    V.sn = 'Could not read the file.';
    render();
  };
  r.readAsText(f);
}
// Fenêtre qui prévient qu'une ancienne sauvegarde a été adaptée.
function mgBox() {
  if (!MG) return '';
  const n = MG.n;
  return `<div style="position:fixed;inset:0;background:#000b;z-index:90;display:flex;align-items:center;justify-content:center;padding:12px" onclick="MG=null;render()"><div class="card" style="max-width:440px;width:100%" onclick="event.stopPropagation()"><b style="font-size:17px">${n ? '⚠ Save too recent' : '⚠ Save updated'}</b><p>${n ? 'This game was created with a newer version of the game and cannot be loaded here. Update the game, or open it in the version where it was created.' : 'This game was created with an older version of the game. It has been adapted automatically: the new features apply right away. To be safe, export a copy from “Saves”.'}</p><div class="ctl"><button class="p" onclick="MG=null;render()">Got it</button></div></div></div>`;
}
// Fenêtre « Sauvegardes ».
function svBox() {
  if (!V.sv) return '';
  return (
    `<div style="position:fixed;inset:0;background:#0008;z-index:70;display:flex;align-items:center;justify-content:center;padding:12px" onclick="V.sv=0;render()"><div class="card" style="max-width:460px;width:100%;max-height:90vh;overflow:auto" onclick="event.stopPropagation()"><b style="font-size:17px">💾 Saves</b>${V.sn ? `<div class="mu">${V.sn}</div>` : ''}` +
    SL.map((k, i) => {
      const m = slotMeta(k);
      return `<div class="row" style="flex-wrap:wrap"><span class="nm"><b>${i ? 'Slot ' + i : 'Autosave'}</b><br><span class="mu">${m ? m.t + ' · Season ' + m.sn + ' · MD' + (m.md + 1) + ' · ' + m.c + ' cr. · ' + m.dt : 'Empty'}${m && (m.dv || 0) > DV ? '<br><b style="color:#e0457b">⚠ Newer version of the game: cannot be loaded</b>' : m && (m.dv || 0) < 2 ? '<br><b style="color:#e0457b">⚠ Save from before the League with divisions: it is no longer compatible with this version of the game</b>' : m && (m.dv || 0) < DV ? '<br><b style="color:#d6891a">⚠ Older version: will be adapted on loading</b>' : ''}</span></span>${i && S ? `<button onclick="slotAct('s',${i})">${V.sc == 's' + i ? 'Overwrite?' : 'Save'}</button>` : ''}${m ? `<button onclick="slotAct('l',${i})" ${(m.dv || 0) > DV || (m.dv || 0) < 2 ? 'disabled' : ''}>Load</button><button onclick="svExp(${i})" title="Download this save as a file">Export</button><button onclick="slotAct('d',${i})">${V.sc == 'd' + i ? 'Confirm?' : '🗑'}</button>` : ''}</div>`;
    }).join('') +
    `<div class="mu" style="margin-top:10px">To play on another device or keep a copy: export a file, then import it there.</div><div class="ctl" style="margin-top:6px">${S ? '<button onclick="svExp(-1)">Export the current game</button>' : ''}<label class="mu">Import into <select onchange="V.isl=+this.value">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${(V.isl || 1) == n ? 'selected' : ''}>Slot ${n}</option>`).join('')}</select></label><input type="file" accept=".json,application/json" onchange="svImp(this)" aria-label="Import a save file"></div><div class="ctl" style="margin-top:10px"><button class="p" onclick="V.sv=0;V.sn='';render()">Close</button></div></div></div>`
  );
}
// Événements aléatoires d'un match (derby, rivalités, incidents).
function evRoll(M) {
  if (M.dby && (M.h == S.t || M.a == S.t))
    mail(
      (M.dby == 'C' ? '⚡ Classico: ' : '🔥 Derby: ') + M.t[0].name + ' – ' + M.t[1].name,
      M.dby == 'C'
        ? 'The great historic rivalry: explosive atmosphere, many more chances and fouls, home ticketing +40%.'
        : 'Derby between two teams from the same planet: electric atmosphere, more chances and fouls, home ticketing +20%.',
    );
  if (S.evt === false) return;
  const A = M.t[0],
    B = M.t[1],
    us = M.h == S.t || M.a == S.t,
    r = Math.random();
  let e = null;
  if ((A.name == 'Pirates' || B.name == 'Pirates') && r < 0.04) e = 'pol';
  else if ((A.name == 'Shadows' || B.name == 'Shadows') && r < 0.04) e = 'sab';
  else {
    const q = Math.random();
    e =
      q < 0.005
        ? 'met'
        : q < 0.01
          ? 'bla'
          : q < 0.015
            ? 'sup'
            : q < 0.02
              ? 'kid'
              : us && q < 0.025
                ? 'cor'
                : null;
  }
  if (!e) return;
  M.ev = { k: e };
  const vs = A.name + ' – ' + B.name,
    hit = (t, n) => {
      const p = t.sq[t.lu[(Math.random() * t.lu.length) | 0]];
      p.inj = n;
      us && t == me() ? fixLU(t) : autoLU(t);
      return p.n;
    };
  let T0 = '',
    x0 = '';
  if (e == 'pol') {
    M.pol = 45 + 3 * ((Math.random() * 11) | 0);
    T0 = 'Police raid';
    x0 =
      vs +
      ': the police have turned up to arrest players. The match will be stopped before the end (0-0, 1 point each).';
  }
  if (e == 'sab') {
    const v = A.name == 'Shadows' ? B : A,
      n = hit(v, 3);
    T0 = 'Shadow sabotage';
    x0 = vs + ' : ' + n + ' (' + v.name + ') was attacked before the match (out for 3 matchdays).';
  }
  if (e == 'met') {
    T0 = 'Meteor shower';
    x0 = vs + ': the pitch is riddled with impacts, the game will be scrappy (fewer chances).';
  }
  if (e == 'bla') {
    M.t.forEach((t) => t.lu.forEach((k) => (t.sq[k].e = Math.max(45, t.sq[k].e - 15))));
    T0 = 'Stadium power cut';
    x0 = vs + ': a power cut wears the players out before kick-off (-15 energy).';
  }
  if (e == 'sup') {
    T0 = 'Pitch invasion';
    x0 =
      vs +
      ': supporters invade the pitch.' +
      (A == me() ? ' The club is fined 300 k.' : '');
    if (A == me()) tx('Fines', -300);
  }
  if (e == 'kid') {
    const t = Math.random() < 0.5 ? A : B,
      n = hit(t, 2);
    T0 = 'Missing player';
    x0 = vs + ' : ' + n + ' (' + t.name + ') disappeared before the match, he will miss 2 matchdays.';
  }
  if (e == 'cor') {
    mail(
      'Suspicious offer before ' + vs,
      'A stranger offers 800 k to “ease” the match. What do you do?',
      [
        ['Accept', 'br', 0],
        ['Decline', 'nb', 0],
      ],
    );
    return;
  }
  mail((us ? 'Event: ' : 'News: ') + T0, x0);
}
// Réponse du joueur à un événement aléatoire.
function actEv(i, j) {
  const m = S.mail[i],
    a = m.a[j];
  if (a[1] == 'br') {
    tx('Bribe', 800);
    S.conf = Math.max(0, S.conf - 15);
    m.b += '\n\n→ You accepted (+800).';
    if (Math.random() < 0.4) {
      tx('Fine', -600);
      mail('Scandal', 'The league uncovered the affair: fine of 600 k.');
    }
  } else {
    S.conf = Math.min(100, S.conf + 5);
    m.b += '\n\n→ You refused: the board appreciates your integrity.';
  }
  m.a = null;
  save();
  render();
}

// Textes juridiques : mentions légales, conditions d'utilisation, confidentialité, cookies.
const LEGD = {
  mn: [
    '📋',
    'Legal notice',
    `<h3>Publisher and nature of the game</h3><p><b>Galactik Manager</b> (“GFM”) is a <b>free, entirely non-profit</b> management game, made by a fan as a hobby: no revenue, advertising, sales or donations are associated with the game. It is distributed without ads, in-app purchases or subscriptions.</p><p>Contact: use the “Report a bug / an idea” button on the home screen.</p><h3>Work the game is inspired by</h3><p>The game is an <b>unofficial fan project</b>. It is not affiliated with, endorsed by or sponsored by the rights holders of the animated series “Galactik Football”. The names, characters, teams and universe mentioned remain the property of their respective owners and are used only as a tribute.</p><p>If you are a rights holder and wish to request a change or removal, contact the author using the button above: it will be dealt with promptly.</p><h3>Hosting</h3><p>The game is a static web page. It is hosted on GitHub Pages (GitHub, Inc., United States) or on the platform that gave you the link.</p><h3>Fonts and third-party resources</h3><p>Fonts are loaded from Google Fonts. No other library or external service is loaded. The team files you export or import in the mod editor are read and created only on your device.</p>`,
  ],
  cg: [
    '📋',
    'Terms of use',
    `<h3>1. Purpose</h3><p>These terms govern the use of the Galactik Manager game. By using it, you accept them.</p><h3>2. Access and free of charge</h3><p>The game is free and provided <b>“as is”</b>, with no guarantee of availability, accuracy or freedom from bugs. It is currently in <b>beta</b>: features may change, be removed or be rebalanced at any time.</p><h3>3. Your games</h3><p>Your games and the teams you create or import are saved <b>only on your device</b>. The author has no access to them and cannot recover them. Remember to <b>export</b> them from the “Saves” screen. An update may make an old save incompatible; compatibility information is shown before a game is created.</p><h3>4. Acceptable use</h3><p>You agree not to try to disrupt the game's hosting, not to redistribute it as if it were yours and not to sell it. The mods, teams and saves you create or share must respect the rights of third parties. A team file received from someone else is imported at your own risk: the game keeps only text and numbers from it and ignores any other content, but you remain responsible for what you choose to import and share.</p><h3>5. Intellectual property</h3><p>The game's code and original elements belong to their author. Elements from the “Galactik Football” universe belong to their rights holders (see Legal notice). Any commercial use is forbidden without prior agreement.</p><h3>6. Feedback and reports</h3><p>Messages sent via the feedback button are voluntary and described on the “Privacy” page. By sending an idea, you allow the author to use it freely in the game.</p><h3>7. Liability</h3><p>To the extent permitted by law, the author cannot be held liable for loss of data, interruption of service or any damage related to the use of the game.</p><h3>8. Changes</h3><p>These terms may change along with the game. The applicable version is the one shown here.</p>`,
  ],
  pc: [
    '🔒',
    'Privacy',
    `<h3>In short</h3><p><b>No account, no ads, no trackers, no audience analytics.</b> The game neither collects nor sells personal data.</p><h3>Data kept on your device</h3><p>The game saves in your browser's local storage: your games (autosave and slots), your settings (text size, sounds, display…), your mods (teams created or imported), and a few markers (introduction or guided tour already seen). This data does <b>not</b> leave your device. The name you give your manager stays in your save.</p><h3>Connections to third-party services</h3><p>When the page loads, your browser contacts <b>Google Fonts</b> (fonts). Like any website, this service receives your IP address and standard technical information, in accordance with its own policy. The host (GitHub Pages) may also keep technical logs.</p><h3>Team files</h3><p>Exporting creates a file on your device; importing reads a file you choose, on your device. Nothing is sent to a server. The game also reads the files in the “mods” folder of its hosting, like any page of the site.</p><h3>“Report a bug / an idea” button</h3><p>Nothing is sent automatically. If you choose “Send to GitHub”, a GitHub page opens with your message pre-filled: you review it and publish it yourself (with your GitHub account, the message is then public). Technical info (game version, browser, club and matchday) is only attached if the box is ticked. Avoid entering personal information.</p><h3>Your rights</h3><p>As your data is stored on your side, you stay in control: you can export it, delete it from the “Saves” screen or by clearing the site data in your browser. For any question, use the feedback button.</p><h3>Minors</h3><p>The game asks for no personal data; younger players are invited to play with a parent's agreement.</p>`,
  ],
  ck: [
    '🛡',
    'Cookies and local storage',
    `<h3>Cookies</h3><p>The game <b>uses no cookies</b>: no advertising cookies, no audience-measurement cookies, no tracking cookies. No consent banner is therefore needed.</p><h3>Local storage (localStorage)</h3><p>To work, the game uses your browser's local storage, strictly necessary to save your games and settings:</p><ul><li><b>Games</b>: autosave and 5 slots.</li><li><b>Settings</b>: text size, contrast, sounds, player display, difficulty…</li><li><b>Mods</b>: your teams created in the editor or imported from a file.</li><li><b>Markers</b>: introduction and guided tour already seen.</li></ul><p>None of this is sent to a server.</p><h3>Offline (PWA)</h3><p>If you install the game, a <i>service worker</i> may keep a copy of the game's files so that it works offline.</p><h3>Clearing it</h3><p>Delete your games from “Saves”, or clear the site data in your browser settings. <b>Warning</b>: this permanently erases your games that haven't been exported.</p>`,
  ],
};
// Fenêtre qui affiche un texte juridique.
function legBox() {
  const d = LEGD[V.lg];
  if (!d) return '';
  return `<div style="position:fixed;inset:0;background:#0008;z-index:76;display:flex;align-items:center;justify-content:center;padding:12px" onclick="V.lg=0;render()"><div class="card legd" style="max-width:640px;width:100%;max-height:90vh;overflow:auto" onclick="event.stopPropagation()"><div class="ctl" style="gap:6px;margin-bottom:8px">${Object.entries(
    LEGD,
  )
    .map(
      ([k, v]) => `<button class="${k == V.lg ? 'p' : ''}" onclick="V.lg='${k}';render()">${v[1]}</button>`,
    )
    .join(
      '',
    )}</div><b style="font-size:18px">${d[0]} ${d[1]}</b><div class="mu" style="margin:2px 0 6px">Galactik Manager · version ${GV} · free fan project</div><div class="legt">${d[2]}</div><div class="ctl" style="margin-top:12px"><button class="p" onclick="V.lg=0;render()">Close</button></div></div></div>`;
}
// Liens vers les textes juridiques en bas du menu.
const legLinks = () =>
  Object.entries(LEGD)
    .map(([k, v]) => `<button class="lgk" onclick="V.lg='${k}';render()">${v[1]}</button>`)
    .join('');

// Bouton « Nouvelle carrière » du menu.
function menuNew() {
  if (S) autosave();
  S = null;
  save();
  V.menu = 0;
  V.cr = { mc: mcNew() };
  render();
}
// Bouton « Visite guidée » du menu.
function menuTour() {
  try {
    localStorage.removeItem('gmtour');
  } catch (e) {}
  V.menu = 0;
  if (S) tourGo(0);
  else render();
}
// Consommation de Fluide pendant un match.
function fz(M, s, f) {
  const t = M.t[s],
    m = t.fo ?? 1,
    df = M.sc[s] - M.sc[1 - s],
    late = M.min >= 60,
    p = Math.max(
      0.12,
      Math.min(
        0.9,
        [0.38, 0.56, 0.74][m] +
          (f - 60) / 500 +
          ((t.m ?? 1) - 1) * 0.04 +
          ((t.pr ?? 1) - 1) * 0.03 +
          (df < 0 ? (late ? 0.1 : 0.05) : df > 0 ? (late ? -0.08 : -0.03) : 0) +
          (m == 0 && late ? 0.2 : 0),
      ),
    );
  if (Math.random() >= p) return false;
  (M.fu = M.fu || [0, 0])[s]++;
  t.lu.forEach((k) => {
    t.sq[k].e = Math.max(40, t.sq[k].e - [0.15, 0.3, 0.6][m]);
  });
  return true;
}
// Liste « Usage du Fluide » (économisé, modéré, abondance).
const foSel = () =>
  `<label>Flux usage <select onchange="me().fo=+this.value;save()">${['Saved', 'Moderate', 'Abundant'].map((m, i) => `<option value="${i}" ${(me().fo ?? 1) == i ? 'selected' : ''}>${m}</option>`).join('')}</select></label>${hp('fo')}`;
// Affiche un écran de chargement court puis exécute une action.
function load(m, f) {
  if (V.ld) return;
  V.ld = m;
  render();
  setTimeout(() => {
    V.ld = null;
    f();
  }, 800);
}
// Écran de chargement.
const ldBox = () =>
  V.ld
    ? `<div style="position:fixed;inset:0;background:#000a;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;gap:12px"><div class="spin"></div><div>${V.ld}</div></div>`
    : '';

// Deux listes de rôles (avec et sans ballon) pour un titulaire de l'écran Tactique.
function roleRow(li, g) {
  
  return rolePk(li, 're', [g], 1) + rolePk(li, 'rs', [g], 1);
}
// Génère parfois une offre d'un autre club pour un de tes joueurs.
function genOffer(force) {
  const t = me();
  if (!force && Math.random() > 0.022) return;
  // Effectif trop juste pour vendre : le club adverse se renseigne seulement (l'événement prévu a quand même lieu).
  if (sqN(t) <= 11) {
    if (force) {
      const tp = t.sq.slice().sort((x, y) => y.o - x.o).slice(0, 4),
        b = tp[(Math.random() * tp.length) | 0],
        o = S.teams.filter((x) => x !== t && !x.nat);
      if (b && o.length) mail('Interest in ' + b.n, o[(Math.random() * o.length) | 0].name + ' made enquiries about ' + b.n + ', but your squad is too thin to sell: the club did not make an offer. Sign players to be able to receive offers.');
    }
    return;
  }
  const c = t.sq.filter((p) => !p.ln),
    w = c.map((p) => Math.max(1, p.o - 45));
  let r = Math.random() * w.reduce((a, b) => a + b),
    k = 0;
  while ((r -= w[k]) > 0) k++;
  const p = c[k],
    cl = S.teams.map((x, i) => i).filter((i) => i != S.t && S.teams[i].sq.length < 15);
  if (!p || !cl.length) return;
  const ci = cl[(Math.random() * cl.length) | 0],
    cn = S.teams[ci].name,
    fee = Math.round(price(p) * (0.9 + Math.random() * 0.5)),
    st = t.lu.some((i) => t.sq[i] === p);
  ensure(p);
  const lv = (n) => (T.find((x) => x[0] == n) || [0, 10])[1],
    ls = lv(cn) - lv(t.name),
    sc =
      0.45 +
      ls * 0.04 +
      (st ? -0.15 : 0.25) +
      (p.age >= 30 ? 0.1 : 0) +
      (p.ct <= 1 ? 0.1 : 0) +
      (p.mo < 35 ? 0.2 : p.mo > 70 ? -0.1 : 0);
  if (Math.random() > Math.max(0.1, Math.min(0.9, sc))) {
    mail(
      'Offer rebuffed by ' + p.n,
      cn +
        ' was offering ' +
        money(fee) +
        ' for ' +
        p.n +
        ', but the player refuses to leave: ' +
        (st ? 'he is a starter and wants to stay.' : 'he still believes in his future here.'),
    );
    return;
  }
  mail(
    'Offer from ' + cn + ' for ' + p.n,
    cn +
      ' offers ' +
      money(fee) +
      ' (value: ' +
      price(p) +
      '). ' +
      p.n +
      ' is ready to leave: ' +
      (st
        ? 'he is looking for a new challenge.'
        : ls > 0
          ? 'he sees more playing time and a better club.'
          : 'he wants more playing time.') +
      ' You can accept, make a counter-proposal (the club may refuse) or decline.',
    [
      ['Accept (' + fee + ')', 'ofA'],
      ['Counter +20% (' + Math.round(fee * 1.2) + ')', 'ofC1'],
      ['Counter +40% (' + Math.round(fee * 1.4) + ')', 'ofC2'],
      ['Decline', 'ofN'],
    ],
  );
  S.mail[0].o = { n: p.n, c: ci, fee };
}
// Réponse à une offre d'un autre club. Pendant la Cup (mode « Les deux »), l'offre concerne le club :
// on repasse un instant dans la League pour trouver le joueur et les clubs.
function actOf(i, j) {
  if (S.mode == 'D' && S.ctx == 'C' && S.alt) {
    swapRaw();
    try {
      actOf0(i, j);
    } finally {
      swapRaw();
      natSyncAll();
    }
    save();
    return render();
  }
  return actOf0(i, j);
}
function actOf0(i, j) {
  const m = S.mail[i],
    a = m.a[j],
    o = m.o,
    t = me(),
    k = t.sq.findIndex((p) => p.n == o.n),
    c = S.teams[o.c];
  m.a = null;
  if (a[1] == 'ofN') {
    m.b += '\n\n→ Offer declined.';
    save();
    return render();
  }
  if (k < 0 || sqN(t) <= 11 || c.sq.length >= 15 || !lgCan(c, t.sq[k])) {
    m.b += '\n\n→ Transfer impossible (player unavailable, minimum squad, club full or buying club’s foreign player quota).';
    save();
    return render();
  }
  let fee = o.fee;
  if (a[1] != 'ofA') {
    const f = a[1] == 'ofC1' ? 1.2 : 1.4;
    if (Math.random() >= (f == 1.2 ? 0.6 : 0.15)) {
      m.b += '\n\n→ Counter-proposal (' + Math.round(o.fee * f) + '): the club withdraws its offer.';
      save();
      return render();
    }
    fee = Math.round(o.fee * f);
    m.b += '\n\n→ Counter-proposal accepted by the club.';
  }
  V.sel = null;
  const p = t.sq[k],
    nm = t.lu.map((x) => t.sq[x].n);
  tx('Transfers', fee);
  tlog('out', p, c.name, fee);
  t.sq.splice(k, 1);
  c.sq.push(p);
  join(p, c);
  t.lu = nm.map((n) => t.sq.findIndex((q) => q.n == n));
  if (t.lu.includes(-1)) autoLU(t);
  mail('Transfer completed', p.n + ' joins ' + c.name + ' for ' + money(fee) + '.');
  autoLU(c);
  save();
  render();
}
// Rivalités entre équipes (derbys).
const RIV = [
    // Classicos : les grandes rivalités historiques (les derbys sont les équipes d'une même planète).
    ['Snow Kids', 'Shadows'],
    ['Lightnings', 'Xenons'],
    ['Technodroids', 'Vortex'],
    ['Pirates', 'Shadows'],
  ],
  // Renvoie 'C' (classico), 'D' (derby : même planète) ou '' (match ordinaire).
  rivK = (a, b) =>
    RIV.some(([x, y]) => (x == a && y == b) || (x == b && y == a)) ? 'C' : a != b && planet(a) == planet(b) ? 'D' : '',
  isDerby = (a, b) => !!rivK(a, b);
// Après un match : met à jour le moral des joueurs (victoire, défaite, confiance).
function moral(M) {
  const t = me(),
    i = M.t.indexOf(t);
  if (i < 0) return;
  const g = M.sc[i],
    c = M.sc[1 - i],
    d = g > c ? 3 + mgb('mw') : g < c ? -3 + mgb('ml') : 0;
  t.sq.forEach((p, k) => {
    const st = t.lu.includes(k);
    p.mo = Math.max(0, Math.min(100, (p.mo ?? 60) + (st ? d + 1 : p.o >= 65 ? -2 : -1)));
    if (p.mo < 25 && p.o >= 65 && !p.rq && !st) {
      p.rq = 1;
      mail(p.n + ' is unhappy', p.n + ' complains about his playing time and could ask to leave.', [
        ['Reassure him (+15 morale)', 'mo', 0],
        ['Ignore', 'no2', 0],
      ]);
      S.mail[0].o = { n: p.n };
    }
  });
}
// Réponse du joueur à un mail de moral.
function actMo(i, j) {
  const m = S.mail[i],
    a = m.a[j],
    p = me().sq.find((x) => x.n == m.o.n);
  if (a[1] == 'mo' && p) {
    p.mo = Math.min(100, (p.mo || 0) + 15);
    m.b += '\n\n→ You reassured him.';
  } else m.b += '\n\n→ You ignored his request.';
  m.a = null;
  save();
  render();
}
// Entraînement quotidien : les joueurs progressent selon l'axe choisi et le staff.
function train() {
  const t = me(),
    ta = S.ta && S.ta.on ? S.ta.s : 0;
  t.sq.forEach((p) => {
    ensure(p);
    // Repos automatique : un joueur sous le seuil se repose jusqu'à +20 points d'énergie.
    if (ta) {
      if (p.e < ta) p.ar = 1;
      else if (p.e >= Math.min(100, ta + 20)) p.ar = 0;
    } else p.ar = 0;
    const iv = trIv(p);
    p.xp = (p.xp || 0) + trGain(p, iv);
    if (iv == 2) p.e = Math.max(45, p.e - 0.5);
    if (iv == 0) p.e = Math.min(100, p.e + 0.5);
    // Reconversion de poste : progresse chaque jour (pause si « Repos », plus vite en « Intensif »).
    if (p.rc) {
      p.rc.left -= [0, 1, 1.6][iv];
      if (p.rc.left <= 0) {
        const to = p.rc.to;
        mail('Retraining complete: ' + p.n, p.n + ' now plays as ' + POSN[to] + '.');
        p.p = to;
        delete p.rc;
      }
    }
    const cp = ptCap(p);
    if (p.o >= cp) p.xp = Math.min(p.xp, 100);
    else if (p.xp >= 100) {
      p.xp -= 100;
      p.o++;
      p.ab = p.ab || {};
      const f = p.fc ?? 0;
      p.ab[f] = Math.min(6, (p.ab[f] || 0) + 2);
      if (p.o >= 70)
        mail('Progress: ' + p.n, p.n + ' moves up to level ' + p.o + ' thanks to training.');
    }
  });
}
// RECONVERSION : un joueur de champ apprend un nouveau poste. Durée selon l'âge ; les gardiens sont exclus.
const POSN = { GK: 'goalkeeper', DEF: 'defender', MID: 'midfielder', ATT: 'attaquant' };
const rcDays = (p) => (p.age <= 21 ? 14 : p.age <= 26 ? 21 : p.age <= 30 ? 28 : 35);
function startRc(i, to) {
  const p = me().sq[i];
  if (!p || p.p == 'GK' || !to || to == 'GK' || to == p.p) return;
  p.rc = { to, left: rcDays(p), tot: rcDays(p) };
  save();
  render();
}
function stopRc(i) {
  const p = me().sq[i];
  if (p) delete p.rc;
  save();
  render();
}
// ===== Onglet « Entraînement » : programmes d'équipe, repos automatique et réglages par joueur =====
const ENG = {
  all: ['Whole squad', () => 1],
  GK: ['Goalkeepers', (p) => p.p == 'GK'],
  DEF: ['Defenders', (p) => p.p == 'DEF'],
  MID: ['Midfielders', (p) => p.p == 'MID'],
  ATT: ['Forwards', (p) => p.p == 'ATT'],
  y: ['Youngsters (24 and under)', (p) => p.age <= 24],
  m: ['25 to 30 years old', (p) => p.age > 24 && p.age <= 30],
  v: ['31 and over', (p) => p.age > 30],
};
const ENP = [
  ['Recovery', '😴', 'Everyone resting: energy goes back up.', () => 0],
  ['Balanced', '⚖️', 'Normal intensity for everyone.', () => 1],
  ['Intensive', '🔥', 'Fast progress, but more fatigue.', () => 2],
  ['Youth first', '🌱', 'Youngsters on intensive, 25 to 30 on normal, 31 and over resting.', (p) => (p.age <= 24 ? 2 : p.age <= 30 ? 1 : 0)],
];
const ENI = ['Rest', 'Normal', 'Intensive'];
// Intensité réellement appliquée aujourd'hui (le repos automatique l'emporte).
const trIv = (p) => (p.ar ? 0 : p.in ?? 1);
// Expérience gagnée en une journée à l'intensité iv.
function trGain(p, iv) {
  const y = p.age <= 24 ? 1.5 : p.age <= 29 ? 1 : 0.5;
  return (((3 + stL('c')) * y * [0.5, 1, 1.8][iv]) / 7) * (1 + skV('f1') + mgb('tx') + (p.age <= 24 ? mgb('ty') : 0));
}
// Jours restants avant +1 niveau (null si le joueur a atteint son potentiel).
const trDays = (p, iv) => (p.o >= ptCap(p) ? null : Math.max(1, Math.ceil((100 - (p.xp || 0)) / trGain(p, iv))));
function entIn(i, v) {
  const p = me().sq[i];
  if (!p) return;
  p.in = v;
  save();
  render();
}
function entAx(i, v) {
  const p = me().sq[i];
  if (p) p.fc = v;
  save();
}
function entPlan(k) {
  const f = ENP[k][3];
  me().sq.forEach((p) => (p.in = f(p)));
  save();
  render();
}
function entBulk(v) {
  const g = ENG[V.eg || 'all'];
  me().sq.forEach((p) => {
    if (g[1](p)) p.in = v;
  });
  save();
  render();
}
function entAuto(on, s) {
  S.ta = { on: on ? 1 : 0, s: s || (S.ta && S.ta.s) || 60 };
  save();
  render();
}
function entView() {
  const t = me(),
    cn = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' },
    ta = S.ta || { on: 0, s: 60 },
    fp = V.ep2 || 'all',
    so = V.es || 'o',
    pn = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', ATT: 'Forward' },
    L = t.sq
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => fp == 'all' || p.p == fp)
      .sort((a, b) => {
        const x = a.p,
          y = b.p;
        if (so == 'a') return x.age - y.age;
        if (so == 'e') return x.e - y.e;
        if (so == 'x') return (trDays(x, trIv(x)) ?? 999) - (trDays(y, trIv(y)) ?? 999);
        return y.o - x.o;
      }),
    opt = (arr, v) => arr.map(([k, l]) => `<option value="${k}" ${v == k ? 'selected' : ''}>${l}</option>`).join(''),
    row = ({ p, i }) => {
      ensure(p);
      const iv = trIv(p),
        d = trDays(p, iv),
        gk = p.p == 'GK',
        ax = (gk ? AT.map((n, j) => (j == 1 ? 'Reflexes' : n)) : AT).map((n, j) => [j, n]),
        en = Math.round(p.e),
        ec = en < 50 ? '#e5484d' : en < 75 ? '#e0a526' : '#2fb36b',
        opts = ['DEF', 'MID', 'ATT'].filter((g) => g != p.p),
        rc = gk
          ? '<span class="mu">Goalkeeper: no retraining</span>'
          : p.rc
            ? `<span class="mu">→ <b>${POSN[p.rc.to]}</b> ${Math.round(100 * (1 - Math.max(0, p.rc.left) / p.rc.tot))} % · ${Math.max(1, Math.ceil(p.rc.left))} j</span><button onclick="stopRc(${i})">Cancel</button>`
            : `<select id="rcs${i}" aria-label="New position">${opts.map((g) => `<option value="${g}">${POSN[g][0].toUpperCase() + POSN[g].slice(1)}</option>`).join('')}</select><button onclick="startRc(${i},document.getElementById('rcs${i}').value)" title="Duration: ${rcDays(p)} days">Retrain</button>`;
      return `<div class="entr"><div class="entn" onclick="prof('sq',${i})" title="Open the profile"><span class="entpo" style="background:${cn[p.p]}">${p.p}</span><span><b>${p.n}</b><span class="mu">${p.age} yrs · lvl ${p.o}</span></span></div><div class="entc"><span class="entl">Energy</span><div class="entb"><i style="width:${Math.max(0, Math.min(100, en))}%;background:${ec}"></i></div><span class="mu">${en} %${p.ar ? ' · 💤 auto-rest' : ''}</span></div><div class="entc"><span class="entl">Progress</span><div class="entb"><i style="width:${d == null ? 100 : Math.round(p.xp || 0)}%"></i></div><span class="mu">${d == null ? (p.o >= 95 ? 'Maximum level' : 'Potential reached') : '+1 level in ~' + d + ' j'}</span></div><div class="entc"><span class="entl">Intensity</span><div class="entg" role="group" aria-label="Intensity">${ENI.map((n, j) => `<button class="${(p.in ?? 1) == j ? 'on' : ''}" onclick="entIn(${i},${j})">${n}</button>`).join('')}</div></div><div class="entc"><span class="entl">Focus</span><select onchange="entAx(${i},+this.value)" aria-label="Training focus">${opt(ax, p.fc ?? 0)}</select></div><div class="entc entrc"><span class="entl">Position</span><div class="ctl">${rc}</div></div></div>`;
    };
  return `<div class="entv"><h1>🏋️ Training ${hp('ent')}</h1><div class="card"><b>Team programmes</b>${hp('entp')}<div class="mu" style="margin:4px 0 8px">Sets the intensity of the whole squad in one click; you can then adjust each player.</div><div class="entpl">${ENP.map(([n, e, d], k) => `<button onclick="entPlan(${k})" title="${d}"><b>${e} ${n}</b><span class="mu">${d}</span></button>`).join('')}</div><div class="ctl" style="margin-top:10px"><label>Apply to <select onchange="V.eg=this.value;render()">${opt(Object.entries(ENG).map(([k, v]) => [k, v[0]]), V.eg || 'all')}</select></label>${ENI.map((n, j) => `<button onclick="entBulk(${j})">${n}</button>`).join('')}</div></div><div class="card"><label class="stl" style="border:0;padding:0"><span><b>💤 Auto-rest</b>${hp('enta')}<span class="mu">A player who is too tired rests on his own, then goes back to his programme as soon as he has recovered.</span></span><span class="sw"><input type="checkbox" ${ta.on ? 'checked' : ''} onchange="entAuto(this.checked)"><i></i></span></label>${ta.on ? `<div class="ctl" style="margin-top:6px"><label>Rest below <select onchange="entAuto(1,+this.value)">${[50, 60, 70].map((v) => `<option value="${v}" ${ta.s == v ? 'selected' : ''}>${v}% energy</option>`).join('')}</select></label><span class="mu">Resume at ${Math.min(100, ta.s + 20)} %.</span></div>` : ''}</div><div class="ctl" style="margin:8px 0"><label>Position <select onchange="V.ep2=this.value;render()">${opt([['all', 'All'], ['GK', 'Goalkeepers'], ['DEF', 'Defenders'], ['MID', 'Midfielders'], ['ATT', 'Forwards']], fp)}</select></label><label>Sort by <select onchange="V.es=this.value;render()">${opt([['o', 'Rating'], ['a', 'Age'], ['e', 'Energy (most tired first)'], ['x', 'Next level (closest first)']], so)}</select></label><span class="mu">${L.length} player${L.length > 1 ? 's' : ''}</span></div><div class="entw">${L.map(row).join('')}</div></div>`;
}
// Convertit un numéro de jour en date.
const dateOf = (d) => dOf((S && S.ctx) || 'L', d),
  FDF = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
  FDC = new Map(),
  fmtDay = (n) => {
    const y = S.season || 1,
      k = y * 1e5 + (n || 0);
    let v = FDC.get(k);
    if (v === undefined) {
      v = FDF.format(new Date(Date.UTC(2026 + y - 1, 7, 1 + (n || 0))));
      FDC.set(k, v);
    }
    return v;
  },
  ACH = {
    s5: 'Unbeaten in 5 matches',
    der: 'Derby king',
    cash: 'Patron (20.0 M)',
    st: 'Legendary stadium',
    star: 'A star is born (rating 80)',
    champ: 'League champion',
    dyn: 'Dynasty (2 titles)',
    cup: 'Cup in the bag',
  };
// Renvoie les deux équipes du prochain match.
function nxI() {
  const e = nextEv();
  if (!e) return null;
  if (e[0] == 'N')
    return [
      { em: '🌑', name: 'Night duel' },
      { em: '', name: 'at the Arena' },
    ];
  const D = e[0] != S.ctx && S.alt ? S.alt : S,
    m = D.fx[D.md] && D.fx[D.md].find(([h, b]) => h == D.t || b == D.t);
  return m ? [D.teams[m[0]], D.teams[m[1]]] : null;
}
// Prochaine journée où votre équipe joue vraiment (poules à nombre impair : une équipe est exemptée à chaque journée).
function nxK(c) {
  const D = c != S.ctx && S.alt ? S.alt : S;
  for (let k = D.md || 0; k < (D.fx || []).length; k++) {
    const m = D.fx[k].find(([h, b]) => h == D.t || b == D.t);
    if (m) return { D, k, m };
  }
  return null;
}
// Bouton « Jouer le match ».
// Mails dont une réponse est attendue (hors contenus cachés, hors mails de plus de 10 jours).
function mailReq() {
  if (!S || !S.mail) return [];
  const r = [];
  S.mail.forEach((m, i) => {
    if (m.x || (m.dt != null && (S.day || 0) - m.dt > 10)) return;
    try {
      if (m.a && m.a.length) {
        if (m.a.some((a) => /^(qa|qr|br|nb)/.test(String(a[1])))) return;
        r.push(i);
      } else if (reps(m).length) r.push(i);
    } catch (e) {}
  });
  return r;
}
// Si une réponse est attendue : redirige vers le mail concerné et bloque la suite de la partie.
function mailGate() {
  const r = mailReq();
  if (!r.length) return false;
  V.tab = 'mail';
  V.mf = 'in';
  V.mq = '';
  V.ms = [];
  V.sb = 0;
  V.mo = r[r.length - 1];
  S.mail[V.mo].u = 0;
  try {
    ntf({ i: 'mail', l: 'Reply required', t: S.mail[V.mo].t, s: 'Reply to continue the game', tp: 'm', go: 'mail' });
  } catch (e) {}
  render();
  return true;
}
function playEv() {
  if (mailGate()) return;
  const e = nextEv();
  if (e && e[0] == 'N') return nbGo();
  ensureCtx();
  startMD();
}

// AVANCE D'UN JOUR : récupération, entraînement, offres, mails…
function dayTick() {
  S.day++;
  const U = new Set(),
    mine = [S.teams[S.t], S.alt && S.alt.teams[S.alt.t]];
  [S.teams, S.alt ? S.alt.teams : []].forEach((a) =>
    a.forEach((t) =>
      t.sq.forEach((p) => {
        if (!U.has(p)) {
          U.add(p);
          p.e = Math.min(
            100,
            p.e + 2 + (mine.includes(t) ? stL('k') * 0.5 + skV('v2') + mgb('en') * 0.5 : 0),
          );
        }
      }),
    ),
  );
  train();
  acTick();
  negTick();
  saleTick();
  if (S.ctx != 'C') aiTransfers();
  agFire();
  mdPre();
  cdrTick();
  rkTick();
  loRefresh();
}
// ======================================================================
// AGENDA DES ÉVÉNEMENTS HORS MATCH
// Les événements qui ne sont pas liés à un match (sponsors, marché, offres pour vos joueurs…) tombent
// autant que possible sur des jours sans match, au plus un par jour. Le lendemain d'un match reste
// libre, et une bonne partie des jours vides aussi, pour laisser des jours de répit.
// Les événements de match (vestiaire, interviews, événements spéciaux) restent le jour du match.
// Le calendrier marque d'un rond jaune les jours où un événement est prévu.
// ======================================================================
const AGK = {
  spon: 'Sponsor offers',
  mkt: 'Market renewal',
  ofr: 'An offer from a club for one of your players',
  np: 'Arcadia News: this week\'s edition',
  cdr: 'Galactik Cup: group draw',
};
// Monde « Ligue » (votre club), s'il existe.
const agL = () => (S.mode == 'C' ? null : S.ctx == 'L' ? S : S.mode == 'D' && S.alt ? S.alt : null);
// Jours occupés : matchs (Ligue, Cup, autres rendez-vous) et lendemains de match.
function agBusy() {
  const B = new Set(),
    add = (d) => {
      B.add(d);
      B.add(d + 1);
    },
    L = agL(),
    W = typeof cupW == 'function' ? cupW() : null;
  if (L) for (let k = 0; k < L.fx.length; k++) add(dOf('L', k));
  if (W) {
    for (let k = 0; k < W.fx.length; k++) add(dOf('C', k));
    const d0 = dOf('C', 0);
    B.add(d0 - CDR_INV);
    B.add(d0 - CDR_MAIL);
  }
  try {
    evs().forEach((e) => add(e[1]));
  } catch (e) {}
  return B;
}
// Planifie les événements de la saison (idempotent : chaque jour n'est décidé qu'une fois).
function agPlan() {
  if (!S) return;
  if (!S.ag || S.ag.s != S.season) S.ag = { s: S.season, d: {}, k: {}, z: {} };
  const A = S.ag,
    L = agL(),
    B = agBusy(),
    free = (d) => d > (S.day || 0) && !B.has(d) && !A.d[d],
    last = L ? dOf('L', L.fx.length - 1) : (S.day || 0) + 60;
  // Événements obligatoires : sponsors après la 3e journée et à la mi-saison, marché toutes les 6 journées.
  if (L) {
    const need = [['spon', 2], ['spon', Math.ceil(L.fx.length / 2)]];
    for (let k = 4; k < L.fx.length - 1; k += 6) need.push(['mkt', k]);
    // La une d'Arcadia News : chaque semaine, quelques jours après le match.
    if (typeof npIssue == 'function') for (let k = 0; k < L.fx.length; k++) need.push(['np', k]);
    need.forEach(([kd, k]) => {
      const key = kd + k;
      if (A.k[key] || k >= L.fx.length) return;
      const t0 = dOf('L', k);
      if (t0 + 1 < (S.day || 0)) return void (A.k[key] = 1);
      let d = 0;
      for (let x = t0 + 2; x <= t0 + (kd == 'np' ? 5 : 7); x++)
        if (free(x)) {
          d = x;
          break;
        }
      if (!d && kd != 'np') for (let x = Math.max(t0 + 1, (S.day || 0) + 1); x <= t0 + 10; x++) if (!A.d[x] && !(agL() && x == dOf('L', k + 1))) { d = x; break; }
      if (d) {
        A.d[d] = { k: kd };
        A.k[key] = 1;
      }
    });
  }
  // Offres des clubs pour vos joueurs : réparties au hasard sur les jours vides restants.
  for (let d = (S.day || 0) + 1; d <= last; d++) {
    if (A.z[d]) continue;
    A.z[d] = 1;
    // Jamais deux jours d'événement d'affilée : on garde des jours de répit.
    if (L && free(d) && !A.d[d - 1] && !A.d[d + 1] && Math.random() < 0.22) A.d[d] = { k: 'ofr' };
  }
}
// Exécute un événement dans le monde « Ligue » (mode Ligue + Cup : échange temporaire si vous êtes dans la Cup).
function agInL(fn) {
  if (S.ctx == 'L' || S.mode == 'L') return fn();
  if (S.mode == 'D' && S.alt) {
    swapRaw();
    try {
      fn();
    } finally {
      swapRaw();
    }
  }
}
// Déclenche l'événement prévu aujourd'hui.
function agFire() {
  try {
    agPlan();
    const e = S.ag.d[S.day];
    if (!e || e.f) return;
    e.f = 1;
    if (e.k == 'spon') sponsor();
    else if (e.k == 'mkt')
      agInL(() => {
        S.mkt = mkt();
        mail(
          'Transfer market',
          S.mkt.some((p) => p.pr)
            ? 'A prismatic card is exceptionally available on the market: a unique opportunity!'
            : S.mkt.some((p) => p.rare)
              ? 'A character from the series is available on the market: don\'t let him slip away!'
              : 'New players are available in the Market tab.',
        );
      });
    else if (e.k == 'ofr') agInL(() => genOffer(1));
    else if (e.k == 'np' && typeof npIssue == 'function') agInL(() => npIssue());
  } catch (x) {}
}
// Jours à marquer dans le calendrier (événements prévus, pas encore passés).
function agDays() {
  const o = new Set();
  try {
    agPlan();
    Object.keys(S.ag.d).forEach((d) => {
      if (+d > (S.day || 0) && !S.ag.d[d].f) o.add(+d);
    });
    const W = cupW();
    if (W && W.md == 0) {
      const d = dOf('C', 0) - CDR_MAIL;
      if (d > (S.day || 0)) o.add(d);
    }
  } catch (e) {}
  return o;
}
// TRANSFERTS ENTRE CLUBS : de temps en temps, un club adverse vend un remplaçant à un autre club.
// Chaque transfert est enregistré dans S.lt (tableau « Transferts de la Ligue »).
function aiTransfers() {
  try {
    if (!S.teams || Math.random() > 0.15) return;
    const mine = me(),
      ok = (t) => t !== mine && t.sq && !t.nat && t.name != MKD.n,
      T = S.teams.filter(ok),
      sellers = T.filter((t) => t.sq.length > 11),
      s = sellers[(Math.random() * sellers.length) | 0];
    if (!s) return;
    const c = s.sq.filter((p, i) => !s.lu.includes(i) && !p.c && !p.pr && !p.rare && !p.ln && !isCap(p, s));
    if (!c.length) return;
    const p = c[(Math.random() * c.length) | 0],
      buyers = T.filter((t) => t !== s && t.sq.length < 15 && lgCan(t, p));
    if (!buyers.length) return;
    const b = buyers[(Math.random() * buyers.length) | 0],
      worst = Math.min(...b.lu.map((i) => (b.sq[i] ? b.sq[i].o : 99)));
    if (p.o + 4 < worst) return;
    const fee = Math.max(10, Math.round(price(p) * (0.85 + Math.random() * 0.35)));
    rmP(s, p);
    b.sq.push(p);
    join(p, b);
    autoLU(b);
    S.lt = S.lt || [];
    S.lt.unshift({ n: p.n, p: p.p, r: p.o, f: s.name, t: b.name, a: fee, s: S.season, d: S.day });
    if (S.lt.length > 40) S.lt.length = 40;
  } catch (e) {}
}
// Change automatiquement de compétition (League/Cup) à la date d'un match de l'autre.
function autoCtx() {
  try {
    if (!S || S.mode != 'D' || !S.alt || (V.m && !V.m.done)) return;
    const e = nextEv(),
      want = e && e[0] != 'N' && S.day >= e[1] ? e[0] : S.ctx;
    if (want != S.ctx) {
      swapRaw();
      natSyncAll();
      V.sel = null;
      V.mk = null;
      V.pf = null;
      V.tab = 'ov';
    }
  } catch (x) {}
}

// Bouton « Continuer » : fait passer UN jour à la fois (un clic = un jour), jusqu'au jour du match.
function skipDays() {
  if (mailGate()) return;
  const e = nextEv();
  if (e && S.day < e[1]) dayTick();
  autoCtx();
  save();
  render();
}
// Transferts entre équipes gérées par l'ordinateur.
function aiMarket() {
  const ai = S.teams.map((t, i) => i).filter((i) => i != S.t);
  for (let k = 0; k < 2; k++) {
    const a = S.teams[ai[(Math.random() * ai.length) | 0]],
      b = S.teams[ai[(Math.random() * ai.length) | 0]];
    if (a === b || a.sq.length <= 11 || b.sq.length >= 15) continue;
    const c = a.sq.filter((p, i) => !a.lu.includes(i) && !p.ln && lgCan(b, p));
    if (!c.length) continue;
    const p = c[(Math.random() * c.length) | 0];
    a.sq.splice(a.sq.indexOf(p), 1);
    b.sq.push(p);
    join(p, b);
    autoLU(a);
    if (p.o >= 70) mail('Transfer: ' + p.n, p.n + ' (' + a.name + ') joins ' + b.name + '.');
  }
}
// Carrière du joueur : palmarès, objectifs, licenciement possible.
function career(M) {
  const i = M.t.indexOf(me());
  if (i < 0) return;
  const g = M.sc[i],
    c = M.sc[1 - i];
  S.pal = S.pal || [];
  S.ach = S.ach || {};
  const A = (id, t) => {
    if (!S.ach[id]) {
      S.ach[id] = 1;
      skXp(40);
      mail('🏆 Achievement: ' + t, 'You unlock “' + t + '”.');
    }
  };
  if (S.form.slice(-5) == 'VVVVV') A('s5', ACH.s5);
  if (g > c && M.dby) {
    A('der', ACH.der);
    if (S.ob) S.ob.dw = (S.ob.dw || 0) + 1;
  }
  if (S.cash >= 20000) A('cash', ACH.cash);
  if (S.st >= 5) A('st', ACH.st);
  if (me().sq.some((p) => p.o >= 80)) A('star', ACH.star);
  if (S.conf <= 5 && S.md >= 8 && !S.fired) S.fired = 1;
  if (S.md >= S.fx.length) {
    const o = stdg(grpOf(me())),
      rk = o.indexOf(me()) + 1;
    S.pal.push({ s: S.season, club: me().name, r: rk, pts: me().pts, cup: null });
    if (rk == 1 && S.ctx != 'C') {
      S.titles = (S.titles || 0) + 1;
      A('champ', ACH.champ);
      if (S.titles >= 2) A('dyn', ACH.dyn);
    }
    if (S.conf <= 15 && rk > S.obj && S.ctx != 'C') S.fired = 1;
  }
}
// Fenêtre « Licencié » en cas de résultats insuffisants.
const frBox = () =>
  S && S.fired
    ? `<div style="position:fixed;inset:0;background:#000c;z-index:80;display:flex;align-items:center;justify-content:center;padding:16px"><div class="card" style="max-width:420px;text-align:center"><div style="font-size:40px">📉</div><b style="font-size:18px">You're sacked</b><p class="mu">The board has lost confidence: poor results and a missed objective.</p><div class="ctl" style="justify-content:center">${S.lc ? '' : '<button onclick="S.fired=0;S.lc=1;S.conf=30;save();render()">🙏 Last chance</button>'}<button class="p" onclick="autosave();S=null;save();V.menu=1;render()">🏠 Menu</button></div></div></div>`
    : '';
// COMPÉTENCES DE MANAGER : branches (Relations, Vestiaire…) et leurs arbres de compétences.
const SKB = {
    r: {
      n: 'Relationships',
      e: '🏛',
      c: '#d6336c',
      w: ['Odile Marchand', 'chair of the board'],
      hi: '“Your reputation precedes you, manager. The board will listen to you more.”',
      g: [
        'The board gives you a vote of confidence: +5% confidence.',
        'Odile pleads your case before the shareholders: +8% confidence.',
        'The board holds you up as an example: +12% confidence.',
      ],
    },
    v: {
      n: 'Dressing room',
      e: '👥',
      c: '#1c9d6a',
      w: ['Haru Okamoto', 'club doctor'],
      hi: '“A close-knit group heals faster. I\'ll look after the dressing room, you handle the rest.”',
      g: [
        'Haru organises a team-bonding session: +8 morale for the whole squad.',
        'A successful team night out: +10 morale for the whole squad.',
        'The dressing room would follow you anywhere: +12 morale for the whole squad.',
      ],
    },
    t: {
      n: 'Tactics',
      e: '📋',
      c: '#e07b00',
      w: ['Brenn Castellan', 'assistant coach'],
      hi: '“I spent the night on the videos. We\'re going to prepare them a surprise.”',
      g: [
        'Brenn shares his video files: +40 experience for each player.',
        'An in-depth tactical session: +60 experience for each player.',
        'Brenn hands you his whole notebook: +80 experience for each player.',
      ],
    },
    f: {
      n: 'Academy',
      e: '🎓',
      c: '#7a3df5',
      w: ['Tiana Roux', 'academy director'],
      hi: '“The youngsters are hungry to play. Give them a chance, they\'ll repay you.”',
      g: [
        'Tiana introduces you to two gems from the academy.',
        'A new batch of talents: two youngsters join the squad.',
        'Tiana saves her best prospects for you: two youngsters join the squad.',
      ],
    },
    c: {
      n: 'Finances',
      e: '💰',
      c: '#0a8fb5',
      w: ['Gaspard Lorin', 'club treasurer'],
      hi: '“Every credit counts. I\'ll find you some savings.”',
      g: [
        'Gaspard unlocks a reserve: +600 k.',
        'A patron won over by your accounts: +1.0 M.',
        'Gaspard closes an excellent financial year: +1.5 M.',
      ],
    },
  },
  SKK = ['r', 'v', 't', 'f', 'c'],
  SKT = {
    r: [
      {
        id: 'r1',
        n: 'Diplomat',
        d: 'A defeat lowers board confidence less.',
        e: [0, 1, 2, 3],
        t: ['', 'Defeat: −2 confidence', 'Defeat: −1 confidence', 'Defeat: no loss'],
      },
      {
        id: 'r2',
        n: 'Network',
        d: 'Your sponsorship contracts bring in more.',
        pre: 'r1',
        e: [0, 0.05, 0.1, 0.15],
        t: ['', 'Sponsors +5%', 'Sponsors +10%', 'Sponsors +15%'],
      },
      {
        id: 'r3',
        n: 'Popularity',
        d: 'A win raises board confidence more.',
        pre: 'r2',
        e: [0, 1, 2, 3],
        t: ['', 'Win: +4 confidence', 'Win: +5 confidence', 'Win: +6 confidence'],
      },
      {
        id: 'r4',
        n: 'Living legend',
        d: 'Board confidence can no longer drop below 10%, and the objective bonus increases by 25%.',
        cap: 'champ',
        e: [0, 1],
        t: ['', 'Confidence floor 10% · bonus +25%'],
      },
    ],
    v: [
      {
        id: 'v1',
        n: 'Team spirit',
        d: 'The whole squad\'s morale improves after each match.',
        e: [0, 0.5, 1, 1.5],
        t: ['', '+0.5 morale per match', '+1 morale per match', '+1.5 morale per match'],
      },
      {
        id: 'v2',
        n: 'Recovery',
        d: 'Players recover more energy each day.',
        pre: 'v1',
        e: [0, 0.5, 1, 1.5],
        t: ['', '+0.5 energy per day', '+1 energy per day', '+1.5 energy per day'],
      },
      {
        id: 'v3',
        n: 'Infirmary',
        d: 'Each injury has a chance of being shortened by one matchday after each match.',
        pre: 'v2',
        e: [0, 0.25, 0.5, 0.75],
        t: ['', '25% chance per match', '50% chance per match', '75% chance per match'],
      },
      {
        id: 'v4',
        n: 'King of the dressing room',
        d: 'No player drops below 30 morale any more: no more transfer requests over playing time.',
        cap: 'der',
        e: [0, 1],
        t: ['', 'Morale floor at 30'],
      },
    ],
    t: [
      {
        id: 't1',
        n: 'Game plan',
        d: 'Strengthens your team\'s defence and attack in matches.',
        e: [0, 0.6, 1.2, 1.8],
        t: ['', 'Defence and attack +0.6', 'Defence and attack +1.2', 'Defence and attack +1.8'],
      },
      {
        id: 't2',
        n: 'Midfield engine',
        d: 'Strengthens midfield in matches.',
        pre: 't1',
        e: [0, 0.6, 1.2, 1.8],
        t: ['', 'Midfield +0.6', 'Midfield +1.2', 'Midfield +1.8'],
      },
      {
        id: 't3',
        n: 'Goalkeeper wall',
        d: 'Strengthens the goalkeeper and his defensive line in matches.',
        pre: 't2',
        e: [0, 0.6, 1.2, 1.8],
        t: ['', 'Goalkeeper +0.6', 'Goalkeeper +1.2', 'Goalkeeper +1.8'],
      },
      {
        id: 't4',
        n: 'Master strategist',
        d: 'Each line of the team gains +1 in matches, on top of the other tactical bonuses.',
        cap: 's5',
        e: [0, 1],
        t: ['', 'All lines +1'],
      },
    ],
    f: [
      {
        id: 'f1',
        n: 'Teacher',
        d: 'Your players progress faster in training.',
        e: [0, 0.1, 0.2, 0.3],
        t: ['', 'Training +10%', 'Training +20%', 'Training +30%'],
      },
      {
        id: 'f2',
        n: 'Talent spotter',
        d: 'The players offered on the transfer market are better.',
        pre: 'f1',
        e: [0, 1, 2, 3],
        t: ['', 'Market +1 level', 'Market +2 levels', 'Market +3 levels'],
      },
      {
        id: 'f3',
        n: 'Young wolves',
        d: 'The academy\'s young talents arrive stronger.',
        pre: 'f2',
        e: [0, 2, 4, 6],
        t: ['', 'Youngsters +2 levels', 'Youngsters +4 levels', 'Youngsters +6 levels'],
      },
      {
        id: 'f4',
        n: 'Elite academy',
        d: 'The academy recruits three youngsters instead of two, each with +3 levels.',
        cap: 'star',
        e: [0, 1],
        t: ['', '3 youngsters per intake · +3 levels'],
      },
    ],
    c: [
      {
        id: 'c1',
        n: 'Ticketing',
        d: 'Ticketing brings in more at every home match.',
        e: [0, 0.05, 0.1, 0.15],
        t: ['', 'Ticketing +5%', 'Ticketing +10%', 'Ticketing +15%'],
      },
      {
        id: 'c2',
        n: 'Negotiator',
        d: 'Wages paid cost the club less.',
        pre: 'c1',
        e: [0, 0.04, 0.08, 0.12],
        t: ['', 'Wages −4%', 'Wages −8%', 'Wages −12%'],
      },
      {
        id: 'c3',
        n: 'Shop',
        d: 'The club shop brings in more.',
        pre: 'c2',
        e: [0, 0.06, 0.12, 0.18],
        t: ['', 'Shop +6%', 'Shop +12%', 'Shop +18%'],
      },
      {
        id: 'c4',
        n: 'Tycoon',
        d: 'A bonus of 1.0 M is paid at the end of each season.',
        cap: 'cash',
        e: [0, 1],
        t: ['', '+1.0 M per season'],
      },
    ],
  },
  SKN = {};
SKK.forEach((b) =>
  SKT[b].forEach((n) => {
    n.b = b;
    SKN[n.id] = n;
  }),
);
Object.assign(HELP, {
  sk: 'At each level, you gain a skill point. Specialisation: you can only invest in 2 branches out of 5. The characters in the chosen branches gain confidence and give you gifts.',
  sk_xp:
    'Experience comes from matches (win 30, draw 12, defeat 6, derby +10), achievements (+40) and season reviews.',
});
SKK.forEach((b) =>
  SKT[b].forEach((n) => {
    HELP['sk_' + n.id] =
      n.d +
      (n.cap
        ? ' Requires the achievement “' + ACH[n.cap] + '” and 6 points in the branch (cost: 2 points).'
        : n.pre
          ? ' Requires “' + SKN[n.pre].n + '”.'
          : '');
  }),
);
// Accès aux points de compétence de la partie.
const SK = () => {
    S.sk = S.sk || { xp: 0, r: {}, ch: {}, g: {}, rs: 0 };
    return S.sk;
  },
  skR = (x) => Math.floor(x) + (Math.random() < x % 1 ? 1 : 0),
  skV = (id) => {
    if (typeof S === 'undefined' || !S || !S.sk) return 0;
    const r = S.sk.r[id] || 0;
    return r ? SKN[id].e[r] : 0;
  },
  skL = (id) => skV(id) + skV('t4'),
  skM = (c) =>
    (c == 'Ticketing'
      ? 1 + skV('c1')
      : c == 'Shop'
        ? 1 + skV('c3')
        : c == 'Wages'
          ? 1 - skV('c2')
          : c == 'Sponsors'
            ? 1 + skV('r2')
            : 1) *
    (['Ticketing', 'Shop', 'Sponsors', 'TV rights', 'Win bonuses'].includes(c)
      ? 1 + mgb('inc')
      : 1) *
    (c == 'Sponsors' || c == 'Shop' ? 1 + mgb('spn') : 1),
  skLv = () => {
    let n = 0;
    const x = SK().xp;
    while (n < 24 && 25 * (n + 1) * (n + 2) <= x) n++;
    return n + 1;
  },
  skCum = (L) => 25 * (L - 1) * L,
  skCost = (n) => (n.cap ? 2 : 1),
  skBp = (b) => SKT[b].reduce((s, n) => s + (SK().r[n.id] || 0) * skCost(n), 0),
  skAct = () => SKK.filter((b) => skBp(b) > 0),
  skSp = () => SKK.reduce((s, b) => s + skBp(b), 0),
  skPts = () => skLv() - skSp(),
  skTr = (b) => Math.min(100, skBp(b) * 8 + (SK().ch[b] || 0));
// Ajoute de l'expérience de manager ; un niveau donne un point de compétence.
function skXp(n) {
  const K = SK(),
    a = skLv();
  K.xp += n;
  const b = skLv();
  if (b > a)
    mail(
      'Level ' + b + ' manager',
      'Your experience takes you to level ' +
        b +
        '. A skill point is available in the Manager tab.',
    );
}
// Vérifie si une compétence peut être achetée.
function skCan(id) {
  const n = SKN[id],
    b = n.b,
    K = SK(),
    r = K.r[id] || 0,
    mx = n.cap ? 1 : 3;
  if (r >= mx) return [0, 'Maximum rank'];
  if (!skBp(b) && skAct().length >= 2) return [0, 'Specialisation: 2 branches already chosen'];
  if (n.cap) {
    if (!(S.ach || {})[n.cap]) return [0, 'Unlock the achievement “' + ACH[n.cap] + '”'];
    if (skBp(b) < 6) return [0, 'Invest 6 points in the branch'];
  } else if (n.pre && !K.r[n.pre]) return [0, 'Requires “' + SKN[n.pre].n + '”'];
  if (skPts() < skCost(n)) return [0, 'Not enough points (' + skCost(n) + ' required)'];
  return [1, ''];
}
// Achète un rang de compétence.
function skBuy(id) {
  const [ok] = skCan(id);
  if (!ok) return;
  const K = SK(),
    n = SKN[id],
    b = n.b,
    first = !skBp(b);
  K.r[id] = (K.r[id] || 0) + 1;
  if (first) {
    const B = SKB[b];
    mail(B.w[0] + ' · ' + B.w[1], B.hi);
  }
  V.skm = '';
  save();
  render();
}
// Remet les compétences à zéro (coûte 600 k).
function skReset() {
  const K = SK(),
    c = 600;
  if (!V.skr) {
    V.skr = 1;
    V.skm = '';
    render();
    return;
  }
  V.skr = 0;
  if (S.cash < c) {
    V.skm = 'Insufficient funds: ' + money(c) + ' required.';
    render();
    return;
  }
  tx('Coaching', -c);
  K.r = {};
  K.rs = (K.rs || 0) + 1;
  V.skm = 'Skills reset: all your points are available again.';
  save();
  render();
}
// Cadeau de bonus lors du déblocage d'une branche.
function skGift(b, t) {
  const B = SKB[b],
    p = me();
  if (b == 'r') S.conf = Math.min(100, S.conf + [5, 8, 12][t]);
  else if (b == 'v') p.sq.forEach((x) => (x.mo = Math.min(100, (x.mo ?? 60) + [8, 10, 12][t])));
  else if (b == 't') p.sq.forEach((x) => (x.xp = (x.xp || 0) + [40, 60, 80][t]));
  else if (b == 'f') youth();
  else tx('Patronage', [600, 1000, 1500][t]);
  mail(B.w[0] + ' · ' + B.w[1], B.g[t]);
}
// Effets des compétences après chaque match.
function skTick(M) {
  const i = M.t.indexOf(me());
  if (i < 0) return;
  const K = SK(),
    t = me(),
    g = M.sc[i],
    c = M.sc[1 - i],
    k = g > c ? 'V' : g < c ? 'D' : 'N';
  skXp((k == 'V' ? 30 : k == 'N' ? 12 : 6) + (M.dby == 'C' ? 15 : M.dby ? 10 : 0) + (k == 'V' && g - c >= 3 ? 5 : 0));
  const m = skV('v1');
  if (m)
    t.sq.forEach((p) => {
      p.mo = Math.min(100, (p.mo ?? 60) + skR(m));
    });
  if (skV('v4'))
    t.sq.forEach((p) => {
      if ((p.mo ?? 60) < 30) p.mo = 30;
    });
  const h = skV('v3');
  if (h)
    t.sq.forEach((p) => {
      if (p.inj > 0 && Math.random() < h) p.inj--;
    });
  SKK.forEach((b) => {
    if (!skBp(b)) return;
    K.ch[b] = Math.min(40, (K.ch[b] || 0) + (k == 'V' ? 2 : 1));
    const G = K.g[b] || 0;
    if (G < 3 && skTr(b) >= [30, 60, 90][G]) {
      K.g[b] = G + 1;
      skGift(b, G);
    }
  });
}
// Page des compétences.
function skView() {
  const K = SK(),
    L = skLv(),
    P = skPts(),
    act = skAct(),
    nx = 25 * L * (L + 1),
    pc = L >= 25 ? 100 : Math.round(((K.xp - skCum(L)) / (nx - skCum(L))) * 100);
  const nodeH = (n) => {
    const r = K.r[n.id] || 0,
      mx = n.cap ? 1 : 3,
      [ok, why] = skCan(n.id);
    return `<div class="skw"><button class="skn ${r ? 'on' : ''}" ${ok ? '' : 'disabled'} onclick="skBuy('${n.id}')"><span class="skh2"><b>${n.cap ? '★ ' : ''}${n.n}</b><span class="skp">${Array.from({ length: mx }, (_, i) => `<i class="${i < r ? 'f' : ''}"></i>`).join('')}</span></span>${r ? `<span class="mu">${n.t[r]}</span>` : ''}${r < mx ? `<span style="font-size:12px">→ ${n.t[n.cap ? 1 : r + 1]} <span class="mu">(${skCost(n)} pt)</span></span>` : ''}${!ok && r < mx ? `<span class="mu skw2">${why}</span>` : ''}</button><span class="skq">${hp('sk_' + n.id)}</span></div>`;
  };
  const brH = (b) => {
    const B = SKB[b],
      pt = skBp(b),
      lk = !pt && act.length >= 2,
      tr = skTr(b);
    return `<div class="skb ${lk ? 'lk' : ''}" style="--bc:${B.c}"><div class="skt"><div class="skav">${B.w[0][0]}</div><div style="min-width:0"><div>${B.e} ${B.n}</div><div class="mu">${B.w[0]} · ${B.w[1]}</div></div></div><div><div class="mu">Confidence of ${B.w[0].split(' ')[0]}</div><div style="display:flex;justify-content:center">${gg(pt ? tr : 0, { size: 64, fs: 34, c: B.c, tt: 'Confidence of ' + B.w[0].split(' ')[0] })}</div><div class="mu">${pt ? 'Gifts: ' + (K.g[b] || 0) + '/3 (at 30, 60 and 90%)' : lk ? 'Locked by your specialisation' : 'Invest a point to meet them'}</div></div>${SKT[b].map((n, i) => (i ? '<div class="skl"></div>' : '') + nodeH(n)).join('')}</div>`;
  };
  return `<div class="card"><div class="ctl" style="justify-content:space-between"><div><b style="font-size:18px">Level ${L}</b>${hp('sk')} <span class="mu">· ${K.xp} XP${L < 25 ? ' · next level at ' + nx : ' · maximum level'}</span>${hp('sk_xp')}</div><div class="ctl"><span><b>${P}</b> point${P > 1 ? 's' : ''} to spend · Specialisation <b>${act.length}/2</b></span><button ${act.length ? '' : 'disabled'} onclick="skReset()">${V.skr ? 'Confirm (−600 k)' : '↺ Reset (600 k)'}</button>${V.skr ? '<button onclick="V.skr=0;render()">Cancel</button>' : ''}</div></div><div style="display:flex;justify-content:center;margin-top:6px">${gg(pc, { size: 70, fs: 34, c: 'var(--ac)', tt: 'Level progress' })}</div>${V.skm ? `<div class="mu" style="margin-top:6px">${V.skm}</div>` : ''}</div><div class="skg">${SKK.map(brH).join('')}</div>`;
}

// Éléments de création du manager : couleurs de peau, cheveux, accessoires, prénoms et noms.
const MGSK = ['#f8d9c0', '#f0bf9a', '#d9a273', '#b5784a', '#8a5632', '#5c3a22'],
  MGHC = ['#1b1b1f', '#4a2f1d', '#8b5a2b', '#d9a441', '#c0392b', '#9aa0a6', '#3ec6e0', '#d63384'],
  MGHS = ['Bald', 'Short', 'Long', 'Bun', 'Curly', 'Spiky'],
  MGAC = ['None', 'Glasses', 'Beard', 'Cap'],
  MGG = [
    ['h', 'Man'],
    ['f', 'Woman'],
    ['x', 'Other'],
  ],
  MGFN = [
    'Alix',
    'Noa',
    'Sacha',
    'Ilan',
    'Maëlys',
    'Yanis',
    'Camille',
    'Soren',
    'Lior',
    'Éden',
    'Tamsin',
    'Kenji',
    'Ruben',
    'Inès',
    'Malo',
    'Zélie',
  ],
  MGLN = [
    'Valcourt',
    'Mareno',
    'Kessler',
    'Ishikari',
    'Duprat',
    'Okonkwo',
    'Brandt',
    'Ferreira',
    'Lemaire',
    'Novak',
    'Santoro',
    'Haddad',
    'Moreau',
    'Tanaka',
    'Rivière',
    'Delacroix',
  ];
// Passés possibles du manager (Ancien commercial, etc.) et leurs bonus.
const BGS = [
  {
    id: 'com',
    e: '💼',
    n: 'Former salesman',
    d: 'A head for business.',
    b: ['Club income +10%', '+500 starting credits'],
    k: { inc: 0.1, cash0: 500 },
  },
  {
    id: 'jou',
    e: '⚽',
    n: 'Former pro player',
    d: 'Knows the dressing room.',
    b: ['Starting morale +10', 'After a match: win +4 morale (instead of +3), defeat −2 (instead of −3)'],
    k: { mo0: 10, mw: 1, ml: 1 },
  },
  {
    id: 'ent',
    e: '📋',
    n: 'Former coach',
    d: 'Respected by the board.',
    b: [
      'Board confidence +15 at the start',
      'Each win: confidence +1',
      'Player progress +10%',
    ],
    k: { cf0: 15, cw: 1, tx: 0.1 },
  },
  {
    id: 'pub',
    e: '🎤',
    n: 'Public figure',
    d: 'The media love him.',
    b: ['Interviews: each positive effect (morale, confidence) +1', 'Sponsors and shop +8%'],
    k: { iv: 1, spn: 0.08 },
  },
  {
    id: 'med',
    e: '🩺',
    n: 'Former sports doctor',
    d: 'Heals quickly and well.',
    b: ['Shorter injuries', 'Energy: +1 recovered per day'],
    k: { med: 1, en: 2 },
  },
  {
    id: 'ana',
    e: '📊',
    n: 'Former analyst',
    d: 'Reads the game like nobody else.',
    b: ['Team strength +1 (defence and attack)'],
    k: { an: 1 },
  },
  {
    id: 'rec',
    e: '🔍',
    n: 'Former scout',
    d: 'Finds the bargains.',
    b: ['Transfers bought −10%', 'Market: players +2 levels'],
    k: { rc: 0.1, mk: 2 },
  },
  {
    id: 'edu',
    e: '🎓',
    n: 'Former youth coach',
    d: 'Develops talent.',
    b: ['Academy youngsters +4 levels', 'Youth progress +15%'],
    k: { ed: 4, ty: 0.15 },
  },
];
Object.assign(HELP, {
  clb: 'First choose a planet on the left, then one of its clubs on the right: its presentation appears in the frame. In Cup mode, you directly choose a planet\'s national team.',
  mc_id:
    'Your manager\'s name and gender. They appear in the first mail and in the Manager tab.',
  mc_look: 'Purely visual appearance: it has no effect on the game.',
  mc_bg:
    'Your manager\'s background gives bonuses for the whole career. Choose one: the choice is final.',
});
// Bonus apporté par le passé du manager.
const mgb = (k) => {
  const g = typeof S !== 'undefined' && S && S.mg && BGS.find((b) => b.id == S.mg.bg);
  return (g && g.k[k]) || 0;
};
// Dessine le portrait du manager.
function mgSvg(m, w) {
  const sk = MGSK[m.sk],
    hc = MGHC[m.hc],
    ol = '#1a1a2e',
    tp = (S && S.teams && S.teams[S.t] && PAL[S.teams[S.t].name]) || ['#6579ae', '#d71921'],
    oc = [tp[0], tp[1], '#2d6a4f', '#e07a1f', '#7b2cbf', '#f1f1f1'][m.oc || 0],
    st = `stroke="${ol}" stroke-width="3" stroke-linejoin="round"`,
    hs = m.hs;
  let back = '',
    front = '';
  if (hs == 2)
    back = `<path d="M32 60 Q30 22 60 20 Q90 22 88 60 L94 112 Q60 122 26 112Z" fill="${hc}" ${st}/>`;
  if (hs == 4)
    back = [
      [38, 44, 10],
      [46, 32, 11],
      [60, 27, 11],
      [74, 32, 11],
      [82, 44, 10],
    ]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}" ${st}/>`)
      .join('');
  if (hs == 3) back = `<circle cx="60" cy="24" r="10" fill="${hc}" ${st}/>`;
  if (hs == 1 || hs == 2 || hs == 3)
    front = `<path d="M35 57 Q35 30 60 30 Q85 30 85 57 Q76 41 60 41 Q44 41 35 57Z" fill="${hc}" ${st}/>`;
  if (hs == 4)
    front = `<path d="M37 54 Q40 38 60 38 Q80 38 83 54 Q76 46 60 46 Q44 46 37 54Z" fill="${hc}" ${st}/>`;
  if (hs == 5)
    front = `<path d="M36 56 L38 34 L48 44 L54 26 L62 42 L70 28 L74 44 L84 34 L84 56 Q76 44 60 44 Q44 44 36 56Z" fill="${hc}" ${st}/>`;
  const ac =
      m.ac == 1
        ? `<circle cx="50" cy="62" r="7" fill="none" ${st.replace('3', '2.5')}/><circle cx="70" cy="62" r="7" fill="none" ${st.replace('3', '2.5')}/><path d="M57 62 L63 62" stroke="${ol}" stroke-width="2.5"/>`
        : m.ac == 3
          ? `<path d="M34 52 Q36 26 60 26 Q84 26 86 52Z" fill="${tp[1]}" ${st}/><path d="M30 52 L90 52 L96 58 L26 58Z" fill="${tp[1]}" ${st}/>`
          : '',
    beard =
      m.ac == 2
        ? `<path d="M37 66 Q38 96 60 98 Q82 96 83 66 Q80 82 60 84 Q40 82 37 66Z" fill="${hc}" ${st}/>`
        : '';
  return `<svg viewBox="0 0 120 130" width="${w}" height="${(w * 130) / 120}" role="img" aria-label="Manager portrait" style="border-radius:16px;background:${tp[0]}33;display:block"><circle cx="100" cy="20" r="26" fill="${tp[1]}" opacity=".18"/>${back}<rect x="52" y="78" width="16" height="20" fill="${sk}" ${st}/><path d="M12 130 Q14 96 44 92 L76 92 Q106 96 108 130Z" fill="${oc}" ${st}/><path d="M50 92 L60 106 L70 92" fill="none" ${st}/><circle cx="36" cy="64" r="5" fill="${sk}" ${st}/><circle cx="84" cy="64" r="5" fill="${sk}" ${st}/><ellipse cx="60" cy="62" rx="24" ry="28" fill="${sk}" ${st}/>${beard}${front}<circle cx="50" cy="62" r="2.6" fill="${ol}"/><circle cx="70" cy="62" r="2.6" fill="${ol}"/><path d="M44 55 L55 54 M65 54 L76 55" stroke="${ol}" stroke-width="2.5" stroke-linecap="round"/><path d="M60 64 L58 71 L62 71" fill="none" stroke="${ol}" stroke-width="2" stroke-linejoin="round" opacity=".6"/><path d="M52 77 Q60 83 68 77" fill="none" stroke="${ol}" stroke-width="2.8" stroke-linecap="round"/>${ac}</svg>`;
}
// Crée un manager au hasard.
function mcNew() {
  const r = (a) => a[(Math.random() * a.length) | 0];
  return {
    fn: r(MGFN),
    ln: r(MGLN),
    g: 'h',
    sk: (Math.random() * 6) | 0,
    hs: (Math.random() * 6) | 0,
    hc: (Math.random() * 8) | 0,
    ac: 0,
    oc: 0,
    bg: null,
  };
}
// Manager en cours de création (avant ou après le choix du club).
const mcO = () => V.mc || (V.cr && V.cr.mc);
// Modifie un champ de la création du manager.
function mcS(k, v) {
  mcO()[k] = v;
  render();
}
// Bouton « Aléatoire » de la création du manager.
function mcRnd() {
  const o = mcO(),
    n = mcNew(),
    r = { ...n, g: o.g, bg: o.bg, n: o.n, pre: o.pre };
  if (V.mc) V.mc = r;
  else V.cr.mc = r;
  render();
}
// Retour pendant la création du manager.
function mcBack() {
  const n = V.mc && V.mc.n;
  if (V.mc && V.mc.pre) V.cr = { mc: V.mc, step: 4 };
  V.mc = null;
  if (n) {
    S = null;
    V.tour = null;
    save();
  }
  render();
}
// Valide la création du manager.
function mcOk() {
  const m = V.mc;
  if (!m || !m.bg) return;
  const fn = (m.fn || '').trim() || 'Alix',
    ln = (m.ln || '').trim();
  S.mg = { fn, ln, g: m.g, sk: m.sk, hs: m.hs, hc: m.hc, ac: m.ac, oc: m.oc, bg: m.bg };
  const t = me(),
    b = BGS.find((x) => x.id == m.bg);
  S.cash += mgb('cash0');
  S.conf = Math.min(100, S.conf + mgb('cf0'));
  if (mgb('mo0')) t.sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + mgb('mo0'))));
  const w = S.mail.find((x) => /^Welcome/.test(x.t));
  if (w) w.b = 'For the attention of ' + fn + ' ' + ln + ' (' + b.n.toLowerCase() + ').\n\n' + w.b;
  V.mc = null;
  save();
  render();
}
// Cartes « Identité » et « Apparence » de la création du manager.
function mcId(m) {
  const sw = (k, arr, cur) =>
      arr
        .map((c, i) => `<button class="sw ${cur == i ? 'on' : ''}" style="background:${c}" title="Choice ${i + 1}" onclick="mcS('${k}',${i})"></button>`)
        .join(''),
    ch = (k, arr, cur) => arr.map((n, i) => `<button class="${cur == i ? 'p' : ''}" onclick="mcS('${k}',${i})">${n}</button>`).join(''),
    tp = (S && S.teams && S.teams[S.t] && PAL[S.teams[S.t].name]) || ['#6579ae', '#d71921'];
  return `<div class="card"><h2>Identity${hp('mc_id')}</h2><label class="mu">First name <input value="${m.fn.replace(/"/g, '')}" maxlength="16" onchange="mcS('fn',this.value)"></label> <label class="mu">Last name <input value="${m.ln.replace(/"/g, '')}" maxlength="16" onchange="mcS('ln',this.value)"></label><div class="ctl" style="margin-top:6px">${MGG.map(([k, n]) => `<button class="${m.g == k ? 'p' : ''}" onclick="mcS('g','${k}')">${n}</button>`).join('')}</div>
<h2>Appearance${hp('mc_look')}</h2><div class="mu">Skin</div><div>${sw('sk', MGSK, m.sk)}</div><div class="mu">Hairstyle</div><div class="ctl">${ch('hs', MGHS, m.hs)}</div><div class="mu">Hair colour</div><div>${sw('hc', MGHC, m.hc)}</div><div class="mu">Accessory</div><div class="ctl">${ch('ac', MGAC, m.ac)}</div><div class="mu">Outfit</div><div>${sw('oc', [tp[0], tp[1], '#2d6a4f', '#e07a1f', '#7b2cbf', '#f1f1f1'], m.oc)}</div></div>`;
}
// Étape 2 de la nouvelle carrière : passé du manager (liste à gauche, résumé et effets à droite).
function mcPas() {
  const m = V.cr.mc,
    b = BGS.find((x) => x.id == m.bg);
  return `<div class="mcw"><div class="ctl"><button onclick="V.cr.step=1;render()">← Manager</button></div><h1>🧑‍💼 Your manager's background</h1><div class="mu" style="margin-bottom:8px">Step 2: choose what ${m.fn} ${m.ln} did before arriving in the League.</div><div class="mcg mcg3"><div class="card"><h2>Possible backgrounds${hp('mc_bg')}</h2><div class="mcbl">${BGS.map((x) => `<button class="mcb ${m.bg == x.id ? 'on' : ''}" onclick="mcS('bg','${x.id}')"><b>${x.e} ${x.n}</b><span class="mu">${x.d}</span></button>`).join('')}</div></div><div class="card mcsm">${b ? `<div class="mcsh">${mgSvg(m, 90)}<div><b style="font-size:18px">${b.e} ${b.n}</b><div class="mu">${m.fn} ${m.ln}</div></div></div><p>${b.d}</p><h2>Effects on your game</h2><ul class="mcl">${b.b.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<div class="mu" style="padding:30px 10px;text-align:center">Tap a background in the list to see its summary and its effects on your game.</div>'}</div></div><button class="p mcnx" ${b ? '' : 'disabled'} onclick="V.cr.step=3;render()">Next →</button></div>`;
}
// Étape 3 de la nouvelle carrière : type de compétition et événements de scénario.
function mcCmp() {
  return `<div class="mcw"><div class="ctl"><button onclick="V.cr.step=2;render()">← Background</button></div><h1>🏆 Championship type</h1><div class="mu" style="margin-bottom:8px">Step 3: choose the competition you want to play.</div><div class="card mdc" style="margin-bottom:12px"><b>Competition</b> ${hp('modes')}<div class="mds">${[
        ['L', 'Galactik League', LGL, 'Manage a club in the great interplanetary league.'],
        [
          'C',
          'Galactik Cup',
          LGC,
          'Your planet\'s national team, World Cup format (groups + knockout stage).',
        ],
        ['D', 'Both', null, 'A club and its planet\'s national team, as in FM.'],
      ]
        .map(
          ([k, n, lg, d]) =>
            `<button class="${(V.nm || 'L') == k ? 'on' : ''}" onclick="V.nm='${k}';render()">${lg ? `<img src="${lg}" alt="">` : `<span class="two"><img src="${LGL}" alt=""><img src="${LGC}" alt=""></span>`}<b>${n}</b><span class="mu">${d}</span></button>`,
        )
        .join('')}</div></div><div class="card" style="display:flex;align-items:center;gap:10px"><label class="stl" style="flex:1;border:0;padding:0"><span><b>🎬 Special events</b><span class="mu">Rare events inspired by the series: police raids, sabotage, meteorites…</span></span><span class="sw"><input type="checkbox" ${V.evt !== 0 ? 'checked' : ''} onchange="V.evt=this.checked?1:0"><i></i></span></label>${hp('evt')}</div><div class="card" style="display:flex;align-items:center;gap:10px"><label class="stl" style="flex:1;border:0;padding:0"><span><b>🃏 Galactik Cards card game</b><span class="mu">A Cards tab: each match earns a booster, collect players and take on the AI in duels. Optional, and fixed for the whole career.</span></span><span class="sw"><input type="checkbox" ${V.tcg !== 0 ? 'checked' : ''} onchange="V.tcg=this.checked?1:0"><i></i></span></label>${hp('tcgon')}</div><button class="p mcnx" onclick="V.cr.step=4;render()">Next →</button></div>`;
}
// Liste de tous les clubs choisissables (série, nouvelles équipes, et club caché s'il est débloqué).
function clbData() {
  const m = V.nm || 'L',
    cl = T.map((t, i) => ({ n: t[0], em: t[2], lv: t[1], pl: planet(t[0]), go: `init(${i},'${m}')`, rec: i == recoT() }));
  if (mkU()) cl.push({ n: MKD.n, em: MKD.em, lv: MKD.l, pl: MKD.nat, hid: 1, go: `V.mkp=1;mkSync();init(TL.length-1,'${m}');V.mkp=0` });
  return cl;
}
// Choix d'une planète / d'un club dans l'étape « Club ».
function clbP(p) {
  V.cr.pl = p;
  V.cr.cl = null;
  render();
}
function clbC(n) {
  V.cr.cl = n;
  render();
}
// Étape 4 de la nouvelle carrière : deux cadres (planètes / clubs de la planète) avec présentation du club.
function clbView() {
  const C = (V.nm || 'L') == 'C',
    q = (x) => String(x).replace(/'/g, "\\'"),
    lvT = (l) => (l >= 15 ? 'Easy to pick up' : l >= 12 ? 'Balanced to pick up' : 'Demanding to pick up');
  const DF = `<div class="card" style="margin-bottom:10px"><div class="ctl"><label>Difficulty <select onchange="V.df=+this.value">${['Easy', 'Normal', 'Hard'].map((n, i) => `<option value="${i}" ${(V.df ?? 1) == i ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${hp('df')}</div></div>`;
  if (C) {
    const P = TN.map((n, i) => ({ n: n[0], em: n[2], lv: n[1], i })),
      p = P.find((x) => x.n == V.cr.pl) || P[0],
      fic = ['Ysolde', 'Vega', 'Kaldor', MKD.nat].includes(planet(p.n)),
      go = `${p.n == MKD.nat ? 'V.mkp=1;mkSync();' : ''}init(${p.n == MKD.nat ? 'TL.length-1' : Math.max(0, T.findIndex((x) => planet(x[0]) == planet(p.n)))},'C',${p.i});V.mkp=0`;
    V.cr.cur = { name: 'the national team of ' + p.n, f: new Function(go) };
    return DF + `<div class="cxw"><div class="card"><h2>National teams ${hp('clb')}</h2><div class="cxp">${P.map((x) => `<button class="${x.n == p.n ? 'on' : ''}" onclick="clbP('${q(x.n)}')"><span class="cxe">${x.em && x.em != '🪐' ? x.em : plIc(planet(x.n), 36)}</span><span><b>${x.n}</b><small class="mu">${planet(x.n) != x.n ? planet(x.n) + ' · ' : ''}Level ${x.lv}/20</small></span></button>`).join('')}</div></div><div class="card cxr"><div class="cxi"><span class="cxe">${plIc(planet(p.n), 56)}</span><div><b style="font-size:20px">${p.n}${fic ? ' ' + FIC : ''}</b><div class="mu">National team of ${planet(p.n)} · Level ${p.lv}/20 · ${fic ? 'fictional planet' : 'planet from the series'} · ${lvT(p.lv)}</div></div></div><p>${PBIO[planet(p.n)] || PBIO[p.n] || ''}</p>${FX[p.n] ? `<div class="cxf"><b>✨ ${p.n == 'Pirates' ? 'Special power (no Flux)' : 'Flux'} : ${FX[p.n].n}</b><div class="mu">${FX[p.n].d}</div></div>` : ''}</div><button class="p mcnx" onclick="V.cr.step=5;render()">Next →</button></div>`;
  }
  const A = clbData(),
    P = [];
  TN.forEach((n) => A.some((c) => c.pl == planet(n[0])) && !P.includes(planet(n[0])) && P.push(planet(n[0])));
  A.forEach((c) => P.includes(c.pl) || P.push(c.pl));
  const pl = P.includes(V.cr.pl) ? V.cr.pl : P[0],
    L = A.filter((c) => c.pl == pl),
    c = L.find((x) => x.n == V.cr.cl) || L[0],
    b = BIO[c.n];
  V.cr.cur = { name: c.n, f: new Function(c.go) };
  return DF + `<div class="cxw"><div class="card"><h2>Planets ${hp('clb')}</h2><div class="cxp">${P.map((n) => `<button class="${n == pl ? 'on' : ''}" onclick="clbP('${q(n)}')"><span class="cxe">${plIc(n, 36)}</span><span><b>${n}</b><small class="mu">${A.filter((x) => x.pl == n).length} club${A.filter((x) => x.pl == n).length > 1 ? 's' : ''}</small></span></button>`).join('')}</div></div><div class="cxc"><div class="card"><h2>Clubs of ${pl}</h2><div class="cxl">${L.map((x) => `<button class="${x.n == c.n ? 'on' : ''}" onclick="clbC('${q(x.n)}')"><span class="cxe">${x.em}</span><span><b>${x.n}${x.hid ? '' : ft(x.n)}</b><small class="mu">${LGI[x.n] ? dvName(LGI[x.n].dv) + ' · ' : ''}Level ${x.lv}/20</small></span></button>`).join('')}</div></div><div class="card cxr"><div class="cxi"><span class="cxe">${c.em}</span><div><b style="font-size:20px">${c.n}${c.hid ? '' : ft(c.n)}</b><div class="mu">Planet: <b>${pl}</b> · Level ${c.lv}/20 · ${c.hid ? 'hidden team' : ['Snow Kids FC', 'Tigres Rouges'].includes(c.n) ? 'club from the series' : 'fictional club'}</div></div></div>${LGI[c.n] ? clbDiv(c) : ''}<p>${b ? b[1] : 'Club from the planet ' + pl + '.'}</p>${FX[c.n] ? `<div class="cxf"><b>✨ ${['Pirates', 'Tigres Rouges'].includes(c.n) ? 'Special power (no Flux)' : 'Flux'} : ${FX[c.n].n}</b><div class="mu">${FX[c.n].d}</div></div>` : ''}<div class="mu"><b>${lvT(c.lv)}</b>${c.rec ? ' · ⭐ Recommended for beginners' : ''}<br>The higher the level, the stronger the club, but the more demanding the board's objective will be.</div></div></div><button class="p mcnx" onclick="V.cr.step=5;render()">Next →</button></div>`;
}
// Étape 5 de la nouvelle carrière : choix de l'emplacement de sauvegarde, puis lancement de la partie.
function mcSav() {
  const m = V.cr.mc,
    b = BGS.find((x) => x.id == m.bg),
    sl = V.cr.sl,
    md = { L: 'Galactik League', C: 'Galactik Cup', D: 'League + Cup' }[V.nm || 'L'];
  return `<div class="mcw"><div class="ctl"><button onclick="V.cr.step=4;render()">← Club</button></div><h1>💾 Save slot</h1><div class="mu" style="margin-bottom:8px">Step 5: choose where to save your new game.</div><div class="card" style="margin-bottom:12px"><h2>Your game</h2><ul class="mcl"><li>Manager: <b>${m.fn} ${m.ln}</b>${b ? ' (' + b.n.toLowerCase() + ')' : ''}</li><li>Competition: <b>${md}</b></li><li>Club: <b>${V.cr.cur ? V.cr.cur.name : '—'}</b></li><li>Difficulty: <b>${['Easy', 'Normal', 'Hard'][V.df ?? 1]}</b> · special events: <b>${V.evt !== 0 ? 'yes' : 'no'}</b></li></ul></div><div class="card"><h2>Slots</h2><div class="sll">${[1, 2, 3, 4, 5].map((i) => {
    const q = slotMeta(SL[i]);
    return `<button class="${sl == i ? 'on' : ''}" onclick="V.cr.sl=${i};render()"><b>Slot ${i}</b><span class="mu">${q ? q.t + ' · Season ' + q.sn + ' · MD' + (q.md + 1) + ' · ' + q.dt : 'Empty'}</span>${q ? '<span class="slw">⚠ Will replace this save</span>' : ''}</button>`;
  }).join('')}</div></div><button class="p mcnx" ${sl ? '' : 'disabled'} onclick="clbStart()">Start the game →</button></div>`;
}
// Crée la partie avec les choix faits, l'enregistre dans l'emplacement choisi et ouvre le jeu.
function clbStart() {
  const k = V.cr && V.cr.sl,
    f = V.cr && V.cr.cur && V.cr.cur.f;
  if (!k || !f) return;
  load('Creating the club…', () => {
    f();
    slotSave(SL[k]);
    render();
  });
}
// ICÔNES DE PLANÈTES : une pastille ronde par planète (différente des écussons de clubs), dessinée en SVG plat.
const PLI = {
  Akillian: ['#bfe9ff', '<ellipse cx="24" cy="9" rx="14" ry="6" fill="#fff"/><ellipse cx="24" cy="40" rx="12" ry="5" fill="#fff"/><path d="M14 24l4 -3 4 3 4 -4 6 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="16" r="1.8" fill="#fff"/><circle cx="12" cy="31" r="1.8" fill="#fff"/>'],
  Ombra: ['#2c1f4d', '<path d="M24 5a19 19 0 1 0 0 38a13 19 0 0 1 0 -38z" fill="#0d0820"/><circle cx="34" cy="17" r="2" fill="#b79cff"/><circle cx="30" cy="31" r="1.5" fill="#b79cff"/><circle cx="37" cy="26" r="1" fill="#fff"/>'],
  Paradisia: ['#5ed39a', '<path d="M24 14c4 3 4 8 0 11c-4 -3 -4 -8 0 -11zM13 24c3 -3 8 -3 11 1c-3 4 -8 4 -11 -1zM35 24c-3 -3 -8 -3 -11 1c3 4 8 4 11 -1zM24 34c4 -3 4 -8 0 -11c-4 3 -4 8 0 11z" fill="#ffd6e8"/><circle cx="24" cy="24" r="3" fill="#ffd23f"/>'],
  Xzion: ['#6f7dff', '<path d="M28 6l-12 20h8l-4 16l14 -22h-8z" fill="#ffe14d" stroke="#1a1a2e" stroke-width="2" stroke-linejoin="round"/>'],
  'Wamba Prime': ['#27b9a0', '<path d="M8 20c6 -8 14 -2 18 -4c4 -2 8 2 12 8c-4 6 -10 2 -14 6c-6 4 -12 -2 -16 -10z" fill="#ffd23f"/><circle cx="33" cy="34" r="4" fill="#ff7a59"/>'],
  Unadar: ['#c4572f', '<path d="M12 40l9 -20h6l9 20z" fill="#7d2e1a"/><path d="M21 20l3 5l3 -5z" fill="#ffb02e"/><circle cx="24" cy="14" r="3" fill="#ffb02e"/><circle cx="31" cy="9" r="2" fill="#ffb02e"/>'],
  'Xenon Archipelago': ['#2d9bf0', '<ellipse cx="15" cy="18" rx="6" ry="4" fill="#7be07b"/><ellipse cx="31" cy="25" rx="8" ry="4.5" fill="#7be07b"/><ellipse cx="19" cy="34" rx="5" ry="3" fill="#7be07b"/><path d="M8 28q4 -3 8 0" fill="none" stroke="#fff" stroke-width="2"/>'],
  Pirates: ['#3c3f4f', '<path d="M24 11c-8 0 -11 5 -11 10c0 3 1 5 3 6v4h16v-4c2 -1 3 -3 3 -6c0 -5 -3 -10 -11 -10z" fill="#f4f4f4"/><circle cx="19.5" cy="22" r="3" fill="#1a1a2e"/><circle cx="28.5" cy="22" r="3" fill="#1a1a2e"/><path d="M22 28v3M26 28v3" stroke="#1a1a2e" stroke-width="2"/>'],
  Hektonïa: ['#38d6e8', '<circle cx="17" cy="28" r="7" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="31" cy="18" r="5" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="32" cy="34" r="3" fill="#fff"/><circle cx="14" cy="14" r="2.5" fill="#fff"/>'],
  Cyclopia: ['#8c5be8', '<ellipse cx="24" cy="24" rx="13" ry="9" fill="#fff"/><circle cx="24" cy="24" r="6.5" fill="#35d07f"/><circle cx="24" cy="24" r="3" fill="#1a1a2e"/><circle cx="26" cy="22" r="1.2" fill="#fff"/>'],
  Technoïd: ['#8e99a8', '<circle cx="24" cy="24" r="8" fill="none" stroke="#3cd0ff" stroke-width="4"/><path d="M24 9v6M24 33v6M9 24h6M33 24h6M13 13l4 4M31 31l4 4M35 13l-4 4M17 31l-4 4" stroke="#3cd0ff" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="2.5" fill="#1a1a2e"/>'],
  Vega: ['#f08ac4', '<path d="M17 12l2 5l5 2l-5 2l-2 5l-2 -5l-5 -2l5 -2z" fill="#fff6a0"/><path d="M33 26l1.8 4.2l4.2 1.8l-4.2 1.8l-1.8 4.2l-1.8 -4.2l-4.2 -1.8l4.2 -1.8z" fill="#fff6a0"/>'],
  Kaldor: ['#5f84c0', '<path d="M24 24m0 0c0 -5 6 -5 6 0c0 8 -12 8 -12 -1c0 -11 18 -11 18 2c0 6 -6 10 -12 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'],
  Ysolde: ['#c9b3ea', '<path d="M5 20q19 8 38 0" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/><path d="M5 28q19 8 38 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="33" cy="14" r="2.5" fill="#fff"/>'],
  Hélion: ['#ffb52e', '<circle cx="24" cy="24" r="8" fill="#fff3a0"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4" stroke="#fff3a0" stroke-width="3" stroke-linecap="round"/>'],
  Kéthros: ['#8b6b4a', '<circle cx="17" cy="18" r="5" fill="#5e4630"/><circle cx="31" cy="28" r="7" fill="#5e4630"/><circle cx="16" cy="34" r="3" fill="#5e4630"/><circle cx="33" cy="14" r="2" fill="#5e4630"/>'],
  Sahélis: ['#e8c070', '<path d="M4 22q6 -6 12 0t12 0t12 0" fill="none" stroke="#fff3c9" stroke-width="3"/><path d="M4 31q6 -6 12 0t12 0t12 0" fill="none" stroke="#c98a2e" stroke-width="3"/><circle cx="33" cy="12" r="3" fill="#fff3c9"/>'],
  Lyrrhia: ['#e871cf', '<path d="M14 18q-4 6 0 12M19 14q-7 10 0 20M24 11q-10 13 0 26M29 14q-7 10 0 20M34 18q-4 6 0 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'],
};
// Dessine l'icône d'une planète (w = largeur en pixels).
function plIc(n, w) {
  const p = PLI[n] || ['#7f8cb5', ''];
  return `<svg class="pli" viewBox="0 0 48 48" width="${w || 34}" height="${w || 34}" role="img" aria-label="Planet ${n}"><defs><clipPath id="plc"><circle cx="24" cy="24" r="19"/></clipPath></defs><circle cx="24" cy="24" r="19" fill="${p[0]}"/><g clip-path="url(#plc)">${p[1]}<ellipse cx="17" cy="14" rx="9" ry="5" fill="#fff" opacity=".22" transform="rotate(-25 17 14)"/></g><circle cx="24" cy="24" r="19" fill="none" stroke="#1a1a2e" stroke-width="3"/><ellipse cx="24" cy="24" rx="23" ry="6" fill="none" stroke="#1a1a2e" stroke-width="2" opacity=".0"/></svg>`;
}
// Étape 1 de la nouvelle carrière : personnalisation du manager (avant le choix du club).
function mcPre() {
  const m = V.cr.mc;
  return `<div class="mcw"><div class="ctl"><button onclick="V.cr=null;V.menu=1;render()">← Menu</button></div><h1>🧑‍💼 Create your manager</h1><div class="mu" style="margin-bottom:8px">Step 1: customise your manager.</div><div class="mcg mcg2"><div class="card mcp">${mgSvg(m, 190)}<b style="font-size:18px;margin-top:8px;display:block">${(m.fn || '…') + ' ' + (m.ln || '')}</b><div class="mu" style="margin:4px 0 10px">Manager</div><div class="ctl" style="justify-content:center"><button onclick="mcRnd()">🎲 Random</button></div></div>${mcId(m)}</div><button class="p mcnx" onclick="V.cr.step=2;render()">Next →</button></div>`;
}
// Écran de création du manager.
function mcView() {
  const m = V.mc,
    b = BGS.find((x) => x.id == m.bg),
    sw = (k, arr, cur) =>
      arr
        .map(
          (c, i) =>
            `<button class="sw ${cur == i ? 'on' : ''}" style="background:${c}" title="Choice ${i + 1}" onclick="mcS('${k}',${i})"></button>`,
        )
        .join('');
  return `<div class="mcw"><div class="ctl"><button onclick="mcBack()">← ${m.n ? 'Back to club choice' : 'Cancel'}</button></div><h1>🧑‍💼 Create your manager</h1><div class="mcg ${m.pre ? 'mcg2' : ''}">
<div class="card mcp">${mgSvg(m, 190)}<b style="font-size:18px;margin-top:8px;display:block">${(m.fn || '…') + ' ' + (m.ln || '')}</b><div class="mu">${b ? b.e + ' ' + b.n : 'Choose a background →'}</div><div class="mu" style="margin:4px 0 10px">Manager of ${me().em} ${me().name}</div>${b ? `<ul class="mcl">${b.b.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}<div class="ctl"><button onclick="mcRnd()">🎲 Random</button><button class="p" ${b ? '' : 'disabled'} onclick="mcOk()">✔ Confirm</button></div></div>
${m.pre ? '' : mcId(m)}
<div class="card"><h2>Background${hp('mc_bg')}</h2><div class="mcbg">${BGS.map((x) => `<button class="mcb ${m.bg == x.id ? 'on' : ''}" onclick="mcS('bg','${x.id}')"><b>${x.e} ${x.n}</b><br><span class="mu">${x.b.join(' · ')}</span></button>`).join('')}</div></div></div></div>`;
}

// Page « Manager » : compétences et carrière.
function careerView() {
  const P = skPts(),
    k = V.ct == 'sk' || V.ct == 'car' ? V.ct : 'ap',
    tb = [['ap', 'Overview'], ['sk', 'Skills' + (P > 0 ? ` <b class="ch" style="padding:0 7px">${P}</b>` : '')], ['car', 'Career']];
  return (
    `<div class="fvw"><div class="tvt mtt">${tb.map(([q, l]) => `<button class="${k == q ? 'on' : ''}" onclick="V.ct='${q}';render()">${l}</button>`).join('')}</div>` +
    (k == 'sk' ? `<div class="sks">${skView()}</div>` : k == 'car' ? careerViewOld() : mgOverview()) +
    '</div>'
  );
}
// Aperçu du manager : portrait, dossier, développement (cliquable), confiance, trophées, succès.
function mgOverview() {
  const g = S.mg,
    b = g && (BGS.find((x) => x.id == g.bg) || BGS[0]),
    K = SK(),
    L = skLv(),
    nx = 25 * L * (L + 1),
    pc = L >= 25 ? 100 : Math.max(0, Math.min(100, Math.round(((K.xp - skCum(L)) / (nx - skCum(L))) * 100))),
    P = skPts(),
    lg = stK().log || [],
    w = lg.filter((x) => x.g > x.c).length,
    n = lg.filter((x) => x.g == x.c).length,
    d = lg.length - w - n,
    wp = lg.length ? Math.round((100 * w) / lg.length) : 0,
    ic = (i) => `<svg class="ic" aria-hidden="true"><use href="#i-${i}"/></svg>`,
    st = (i, v, l) => `<div class="mgs">${ic(i)}<b>${v}</b><small>${l}</small></div>`,
    pal = (S.pal || []).slice().reverse(),
    a = S.ach || {},
    ks = Object.keys(ACH),
    tile = (br) => {
      const B = SKB[br],
        on = skBp(br) > 0,
        lk = !on && skAct().length >= 2,
        mx = SKT[br].reduce((x, nd) => x + (nd.cap ? 1 : 3), 0),
        got = SKT[br].reduce((x, nd) => x + (K.r[nd.id] || 0), 0);
      return `<div class="mgt ${on ? 'on' : lk ? 'lk' : ''}" style="--bc:${B.c}"><span class="skav">${B.w[0][0]}</span><b>${B.n}</b><small>${on ? 'Confidence ' + skTr(br) + ' %' : lk ? 'Locked' : 'To unlock'}</small>${gg(Math.round((100 * got) / mx), { size: 54, fs: 34, c: B.c, tt: 'Unlocked ' + got + '/' + mx })}<small>Unlocked ${got}/${mx}</small></div>`;
    };
  return `<div class="mgw"><div class="mgl"><div class="card mgc">${
    g
      ? `<div class="mgpt">${mgSvg(g, 150)}</div><b class="mgn">${g.fn} ${g.ln}</b><div class="mu">${b.n}</div><ul class="mcl">${b.b.map((x) => `<li>${x}</li>`).join('')}</ul><div class="mgv"><b>Level ${L}</b>${hp('sk')}</div><div class="bar" style="width:100%;height:8px"><i style="width:${pc}%;background:var(--ac)"></i></div><div class="mu">${K.xp} XP${L < 25 ? ' / ' + nx : ' · maximum level'}</div><div class="mgpts">${P} skill point${P > 1 ? 's' : ''}</div>`
      : `<b>Your manager</b><div class="mu" style="margin:4px 0 8px">This game doesn't have a custom manager yet.</div><button class="p" onclick="V.mc=mcNew();render()">Create my manager</button>`
  }</div><div class="card mgc"><b>Board confidence</b>${hp('car1')}${gg(S.conf, { size: 130, fs: 34, c: S.conf < 25 ? '#d33' : 'var(--ok)', tt: 'Confidence' })}<div class="mu">Objective: top ${S.obj} · titles: ${S.titles || 0}${S.lc ? ' · last chance used' : ''}</div><div class="mgob">${obView()}</div></div></div>
  <div class="mgm"><div class="mgtop"><div class="card mgc"><div class="fvh"><b>Manager file</b></div><div class="mgdos">${gg(wp, { size: 130, fs: 34, c: 'var(--ok)', tt: 'Win percentage' })}<div class="mu" style="text-align:center">Win percentage</div></div><div class="mgsr">${st('ball', lg.length, 'Played')}${st('check', w, 'Wins')}${st('meh', n, 'Draws')}${st('cross', d, 'Defeats')}${st('trophy', S.titles || 0, 'Trophies')}</div></div>
  <div class="card mgc mgdev" role="button" tabindex="0" onclick="V.ct='sk';render()" onkeydown="if(event.key=='Enter')this.click()"><div class="fvh"><b>Manager development</b>${hp('sk')}<span class="mu" style="margin-left:auto">${P > 0 ? P + ' point' + (P > 1 ? 's' : '') + ' to spend ›' : 'See the skills ›'}</span></div><div class="mgtl">${SKK.map(tile).join('')}</div></div></div>
  <div class="mgbot"><div class="card mgc"><div class="fvh"><b>Trophies and honours</b></div><div class="fvth mgph"><span>Season</span><span>Club</span><span>Rank</span><span>Pts</span><span>Cup</span></div><div class="fvtb">${
    pal.map((e) => `<div class="fvtr mgph"><span>${e.s}</span><span class="fvcl">${e.club}</span><b style="color:${e.r == 1 ? '#e8a20c' : 'inherit'}">${e.r == 1 ? ic('trophy') + ' ' : ''}${e.r}</b><span>${e.pts}</span><span>${e.cup || '—'}</span></div>`).join('') || '<div class="mu" style="padding:14px 2px;text-align:center">No season finished yet.</div>'
  }</div></div>
  <div class="card mgc"><div class="fvh"><b>Achievements</b><span class="mu">${Object.keys(a).length}/${ks.length}</span></div><div class="fvtb" style="max-height:300px">${ks.map((q) => `<div class="mgach ${a[q] ? 'on' : ''}">${ic(a[q] ? 'trophy' : 'lock')}<span>${ACH[q]}</span></div>`).join('')}</div></div></div></div></div>`;
}
// Mails d'interview avant/après match : listes de situations et de réponses possibles.
const MDP = [
    {
      t: 'Interview: before the match',
      q: 'How are you approaching the match against @O?',
      o: [
        {
          l: 'Show confidence: “We\'re going to win.”',
          r: 'You promise victory. The media will remember your words.',
          pr: 1,
        },
        {
          l: 'Stay respectful towards the opponent',
          r: 'A sober answer, well received.',
          cf: 1,
          mo: 1,
        },
        { l: '“No comment.”', r: 'The journalist leaves disappointed.', cf: -1 },
      ],
    },
    {
      t: 'Interview: the state of the squad',
      q: 'Are your players ready to face @O?',
      o: [
        {
          l: 'Praise the group for its work',
          r: 'The players appreciate being mentioned publicly.',
          mo: 3,
        },
        {
          l: 'Pile on the pressure: “We\'ll have to do better.”',
          r: 'The message gets through, but some take it badly.',
          mo: -2,
          cf: 2,
        },
        { l: 'Dodge the question', r: 'You avoid the subject.' },
      ],
    },
    {
      t: 'Interview: the board',
      q: 'Is the board expecting a specific result against @O?',
      o: [
        { l: 'Defend the board\'s decisions', r: 'The board appreciates your loyalty.', cf: 3, mo: -1 },
        {
          l: 'Regret the lack of resources',
          r: 'The players back you, the board less so.',
          mo: 3,
          cf: -3,
        },
        { l: 'Stay neutral', r: 'Nothing to report.' },
      ],
    },
    {
      t: 'Interview: the Flux',
      q: 'The Flux is a hot topic before @O: what\'s your view?',
      o: [
        {
          l: 'Defend the Flux: “It\'s our strength.”',
          r: 'The players feel supported.',
          mo: 2,
          cf: -1,
        },
        {
          l: 'Play it down: “Talent comes first.”',
          r: 'A cautious stance that reassures the board.',
          cf: 2,
          mo: -1,
        },
        { l: 'Don\'t take a position', r: 'You keep your distance.' },
      ],
    },
  ],
  MDW = [
    {
      t: 'Interview: after the win',
      q: 'Who do you dedicate this win against @O to?',
      o: [
        { l: 'To the players', r: 'The dressing room savours it.', mo: 4 },
        { l: 'To the supporters', r: 'The crowd is won over.', cf: 3, mo: 1 },
        { l: 'To the board', r: 'A nice gesture towards the management.', cf: 4, mo: -1 },
      ],
    },
  ],
  MDN = [
    {
      t: 'Interview: after the draw',
      q: 'A draw against @O: what happened?',
      o: [
        { l: 'Stay positive: “We\'re making progress.”', r: 'A positive message for the group.', mo: 2 },
        { l: 'Admit your own mistakes', r: 'The board appreciates your clear-sightedness.', cf: 2, mo: -1 },
        { l: 'Criticise the refereeing', r: 'The players approve, the board less so.', mo: 3, cf: -3 },
      ],
    },
  ],
  MDL = [
    {
      t: 'Interview: after the defeat',
      q: 'Defeat against @O: who is to blame?',
      o: [
        { l: 'Take responsibility', r: 'You take the defeat on yourself.', cf: 2, mo: 1 },
        { l: 'Protect the players', r: 'The dressing room thanks you.', mo: 4, cf: -1 },
        { l: 'Point the finger at the team', r: 'The players take it very badly.', mo: -6, cf: 1 },
        {
          l: 'Criticise the refereeing',
          r: 'The players applaud, the board grinds its teeth.',
          mo: 2,
          cf: -4,
        },
      ],
    },
  ];
MDW.push({
  t: 'Interview: what\'s next',
  q: 'What is your objective for the rest of the season?',
  o: [
    { l: 'Aim for the title without fear', r: 'Open ambition that fires up the dressing room.', mo: 3, cf: -1, pr: 0 },
    { l: 'Stay humble: “One match at a time.”', r: 'A measured answer, appreciated by the board.', cf: 2 },
    { l: 'Congratulate the opponent', r: 'A fine gesture of fair play.', cf: 1, mo: 1 },
  ],
});
MDN.push({
  t: 'Interview: the verdict',
  q: 'Are you satisfied with the point against @O?',
  o: [
    { l: 'Yes, a precious point', r: 'You play it down: the group breathes again.', mo: 1, cf: 1 },
    { l: 'No, we wanted all three points', r: 'Your high standards are praised, but the group feels the pressure.', mo: -1, cf: 2 },
    { l: 'No comment', r: 'The journalist doesn\'t insist.' },
  ],
});
MDL.push({
  t: 'Interview: the reaction',
  q: 'Do you plan to change anything in your team?',
  o: [
    { l: 'Yes, changes are coming', r: 'The dressing room is on its guard.', mo: -2, cf: 2 },
    { l: 'No, I keep my faith in the group', r: 'The players appreciate your support.', mo: 3, cf: -1 },
    { l: 'I need to analyse before deciding', r: 'A cautious answer.', cf: 1 },
  ],
});
// ===== Questions et mails de presse variés, qui citent les joueurs du match =====
// ne = information nécessaire : sc (buteur), mvp (homme du match), gk (gardien), sub (remplaçant entré), low (joueur en difficulté), star (vedette), inj (blessé).
// pm = [lettre du joueur, variation de son moral] ; cr = crédits ; mo / cf = moral de l'équipe / confiance du conseil.
MDP.push(
  {
    t: 'Interview: the star', ne: 'star',
    q: '@P is your most prominent player: are you counting on him against @O?',
    o: [
      { l: 'Yes, he\'s our leader', r: 'The player feels entrusted with a real mission.', pm: ['P', 5] },
      { l: 'I\'m counting on the whole group', r: 'A collective message that reassures the dressing room.', mo: 2 },
      { l: 'Save him for later', r: 'Cautious: the board appreciates your season management.', cf: 2, pm: ['P', -2] },
    ],
  },
  {
    t: 'Interview: the injured player', ne: 'inj',
    q: '@J is in the infirmary: is that a blow before @O?',
    o: [
      { l: 'Reassure him publicly', r: 'The player appreciates your support.', pm: ['J', 5] },
      { l: 'Play it down: “The squad is deep.”', r: 'You stay in control, the board nods.', cf: 2 },
      { l: 'Admit it\'s a real loss', r: 'Honest, but the dressing room is a little worried.', mo: -1, pm: ['J', 3] },
    ],
  },
  {
    t: 'Interview: the predictions',
    q: 'The predictions make @O favourites. What do you say?',
    o: [
      { l: 'All the better, we love being the underdog', r: 'The players feel freed from the pressure.', mo: 3 },
      { l: 'Predictions don\'t win matches', r: 'A classic answer, considered very professional.', cf: 2 },
      { l: 'Provoke them: “We\'ll show them.”', r: 'The gauntlet is thrown down: the supporters love it, the board slightly less.', mo: 2, cf: -1 },
    ],
  },
  {
    t: 'Interview: the opponent\'s style',
    q: 'What do you think of @O\'s style of play?',
    o: [
      { l: 'An opponent who commands respect', r: 'Fair play praised by the press.', cf: 2 },
      { l: 'A rough game, but we\'ll know how to respond', r: 'Your players feel warned and motivated.', mo: 2, cf: -1 },
      { l: 'Mock their lack of ideas', r: 'A little dig that amuses the supporters.', mo: 1, cf: -2 },
    ],
  },
  {
    t: 'Interview: the mood',
    q: 'What\'s the mood in the dressing room this week?',
    o: [
      { l: 'Excellent, we feel invincible', r: 'Fine confidence on show, but the pressure is rising.', mo: 2, pr: 0, cf: 1 },
      { l: 'Serious and focused', r: 'The board appreciates the group\'s rigour.', cf: 2 },
      { l: 'Tense: we need to get back to work', r: 'Frank, but the dressing room doesn\'t like dirty laundry aired in public.', mo: -2, cf: 1 },
    ],
  },
);
MDW.push(
  {
    t: 'Interview: the scorer', ne: 'sc',
    q: '@S scored against @O: is he your best attacking asset?',
    o: [
      { l: 'Heap praise on him', r: 'The scorer savours it, but the rest of the group notes the difference.', pm: ['S', 6], mo: -1 },
      { l: 'Highlight the collective effort', r: 'A team message appreciated by everyone.', mo: 3 },
      { l: 'Ask even more of him', r: 'Demanding: the board approves, the player takes it philosophically.', cf: 2, pm: ['S', -2] },
    ],
  },
  {
    t: 'Interview: the player of the match', ne: 'mvp',
    q: '@M is named player of the match: did he deserve it?',
    o: [
      { l: 'Yes, a real leader', r: 'The player is touched by your words.', pm: ['M', 6], cf: 1 },
      { l: 'The whole group shone', r: 'The dressing room thanks you for sharing the spotlight.', mo: 3 },
      { l: 'Joke: “He\'ll be asking for a bonus again!”', r: 'The press room laughs, the player much less so.', pm: ['M', -3], cf: 1 },
    ],
  },
  {
    t: 'Interview: the goalkeeper', ne: 'gkw',
    q: '@K was precious in goal: a word about him?',
    o: [
      { l: 'Praise his composure', r: 'The goalkeeper is delighted with this recognition.', pm: ['K', 5] },
      { l: 'Congratulate the whole defence', r: 'The defenders feel valued.', mo: 3 },
      { l: 'Keep it simple: “He does his job.”', r: 'A neutral answer that doesn\'t make waves.' },
    ],
  },
  {
    t: 'Interview: the substitute', ne: 'sub',
    q: '@X came on and made an impression: your reaction?',
    o: [
      { l: 'Praise the strength of your bench', r: 'The whole group feels involved: competition is stimulating.', mo: 3 },
      { l: 'Promise him more playing time', r: 'The player believes it, the starters slightly less.', pm: ['X', 6], mo: -1 },
      { l: 'Stay measured', r: 'Nothing more to add.', cf: 1 },
    ],
  },
  {
    t: 'Interview: the turning point',
    q: 'What was the turning point of the match against @O?',
    o: [
      { l: 'A tactical adjustment', r: 'The press praises your reading of the game.', cf: 3 },
      { l: 'The players\' mindset', r: 'The dressing room feels put in the spotlight.', mo: 3 },
      { l: 'A bit of luck', r: 'A modest answer, much appreciated by the public.', mo: 1, cf: 1 },
    ],
  },
);
MDN.push(
  {
    t: 'Interview: the scorer in the draw', ne: 'sc',
    q: '@S scored, but the match ends in a draw: disappointed for him?',
    o: [
      { l: 'Congratulate him despite the result', r: 'A grateful player.', pm: ['S', 5] },
      { l: 'Say we should have finished the job', r: 'Demanding: the board approves.', cf: 2, mo: -1 },
      { l: 'Praise the collective performance', r: 'The group appreciates it.', mo: 2 },
    ],
  },
  {
    t: 'Interview: the logic of the match',
    q: 'Is the result fair given the match against @O?',
    o: [
      { l: 'Yes, nobody deserved to win', r: 'A clear-sighted analysis, praised.', cf: 2 },
      { l: 'No, we deserved better', r: 'You back your players, who feel understood.', mo: 3, cf: -1 },
      { l: 'Details decided it', r: 'An answer without controversy.', cf: 1 },
    ],
  },
  {
    t: 'Interview: the goalkeeper in the draw', ne: 'gka',
    q: '@K avoided the worst in goal: a word on his performance?',
    o: [
      { l: 'He saved the point', r: 'The goalkeeper is touched by this recognition.', pm: ['K', 5] },
      { l: 'The defence must protect the box better', r: 'A gentle reminder.', mo: -1, cf: 2 },
      { l: 'Don\'t single out one player', r: 'You preserve the unity of the group.', mo: 1 },
    ],
  },
);
MDL.push(
  {
    t: 'Interview: the struggling player', ne: 'low',
    q: '@L seemed to struggle against @O: will he stay in the team?',
    o: [
      { l: 'Defend him: “He has my confidence.”', r: 'The player will be grateful.', pm: ['L', 6] },
      { l: 'Give him a warning', r: 'A clear message, but not very popular.', pm: ['L', -5], cf: 1 },
      { l: 'Don\'t name anyone', r: 'You avoid pointing the finger at a player.', mo: 1 },
    ],
  },
  {
    t: 'Interview: the beaten goalkeeper', ne: 'gkl',
    q: '@K conceded several goals: is it his fault?',
    o: [
      { l: 'No, it\'s the whole team', r: 'The goalkeeper feels supported.', pm: ['K', 5], mo: 1 },
      { l: 'He must do better', r: 'Frank, but the goalkeeper takes the blow.', pm: ['K', -4], cf: 1 },
      { l: 'I don\'t talk about individuals', r: 'A position of principle.', mo: 1 },
    ],
  },
  {
    t: 'Interview: the consolation', ne: 'sc',
    q: '@S saved face: is that a consolation?',
    o: [
      { l: 'A bright spot on a difficult evening', r: 'The scorer appreciates a little spotlight.', pm: ['S', 4] },
      { l: 'No, only winning counts', r: 'A demanding message for the whole dressing room.', cf: 2, mo: -1 },
      { l: 'We have to look ahead', r: 'An answer focused on what\'s next.', mo: 1, cf: 1 },
    ],
  },
  {
    t: 'Interview: the supporters',
    q: 'The supporters are disappointed: a message for them?',
    o: [
      { l: 'Thank them and apologise', r: 'A strong gesture, appreciated in the stands.', cf: 3 },
      { l: 'Promise a reaction in the next match', r: 'The group feels the challenge, but the pressure rises.', mo: 2, cf: -1 },
      { l: 'Ask for patience', r: 'The public is still waiting for results.', cf: 1, mo: 1 },
    ],
  },
);
// Mails de presse variés (après un match) : chaque mail pose une question différente, avec ses propres réponses.
const PZ = [
  {
    t: 'Press: the match\'s scorer', ne: 'sc', k: 'S',
    b: (f) => `The Arcadia News newsroom is interested in ${f.S}, scorer in the match. “Is he the future face of your attack?”`,
    o: [
      { l: 'Present him as a key player', r: 'The player gains confidence, the press picks up your words.', pm: ['S', 6] },
      { l: 'Talk about one player among others', r: 'You keep the dressing room balanced.', mo: 2 },
      { l: 'Stay vague', r: 'The newsroom doesn\'t insist.', cf: 1 },
    ],
  },
  {
    t: 'Press: the player of the match', ne: 'mvp', k: 'M',
    b: (f) => `${f.M} was named player of the match. Arcadia News asks you to describe him in one word.`,
    o: [
      { l: '“Irreplaceable”', r: 'The player is flattered, his teammates slightly less so.', pm: ['M', 6], mo: -1 },
      { l: '“Hard-working”', r: 'A sober compliment, well received by the whole dressing room.', pm: ['M', 3], mo: 1 },
      { l: '“He does what he has to do”', r: 'The answer lacks warmth.', pm: ['M', -2] },
    ],
  },
  {
    t: 'Press: the goalkeeper in the spotlight', ne: 'gkw', k: 'K',
    b: (f) => `The press looks back at the performance of ${f.K}. “Is he the best goalkeeper in the league?”`,
    o: [
      { l: 'Yes, without hesitation', r: 'The goalkeeper feels carried by the public.', pm: ['K', 6] },
      { l: 'He\'s improving every week', r: 'A balanced answer that motivates the player.', pm: ['K', 3], cf: 1 },
      { l: 'I don\'t make comparisons', r: 'Nothing to report.' },
    ],
  },
  {
    t: 'Press: a substitute in the spotlight', ne: 'sub', k: 'X',
    b: (f) => `${f.X} made a strong impression coming off the bench. The journalists want to know if he'll become a starter.`,
    o: [
      { l: 'He\'ll get his chance', r: 'The player is inspired, the dressing room takes note.', pm: ['X', 6] },
      { l: 'The squad is deep, everyone deserves their place', r: 'Everyone feels involved.', mo: 2 },
      { l: 'Not up for discussion', r: 'The subject is closed.', cf: 1 },
    ],
  },
  {
    t: 'Press: refereeing controversy', ne: 'nw',
    b: () => 'A refereeing decision is controversial after the match. The newsroom asks for your reaction.',
    o: [
      { l: 'Accept the decision', r: 'A measured manager: the board appreciates it.', cf: 3 },
      { l: 'Denounce the refereeing', r: 'Your players approve, the League less so.', mo: 3, cf: -3 },
      { l: 'Don\'t comment', r: 'The controversy slowly dies down.', cf: 1 },
    ],
  },
  {
    t: 'Press: transfer rumour', ne: 'star', k: 'P',
    b: (f) => `Rumour has it: a big club is said to be interested in ${f.P}. What do you say?`,
    o: [
      { l: 'He\'s not for sale', r: 'The player feels wanted, the board looks on.', pm: ['P', 6], cf: -1 },
      { l: 'Everyone has a price', r: 'The board appreciates the pragmatism, the player much less so.', pm: ['P', -4], cf: 2 },
      { l: 'No comment', r: 'The rumour keeps going.', pm: ['P', 1] },
    ],
  },
  {
    t: 'Press: the dressing room',
    b: () => 'Arcadia News is preparing a report on the dressing-room atmosphere and invites you to speak.',
    o: [
      { l: 'Open the doors to the cameras', r: 'A great image of the club: the players are happy with the exposure.', mo: 2, cf: 2 },
      { l: 'Prefer discretion', r: 'The dressing room stays a sanctuary.', mo: 1 },
      { l: 'Politely decline', r: 'The newsroom is a little offended.', cf: -1 },
    ],
  },
  {
    t: 'Press: manager profile',
    b: () => 'A magazine is preparing a profile of you. What image of your football philosophy do you want to give?',
    o: [
      { l: 'Attacking, spectacular football', r: 'The supporters love it, the board is waiting for results.', mo: 2, cf: -1 },
      { l: 'Rigorous, solid football', r: 'The board is won over by your seriousness.', cf: 2 },
      { l: 'A manager close to his players', r: 'The dressing room feels valued.', mo: 3 },
    ],
  },
];
// Informations sur le match qui vient de se terminer (buteurs, homme du match, gardien…), pour personnaliser les questions.
function pcFacts(M) {
  try {
    const i = M.t.indexOf(me()),
      L = (M.rt && M.rt[i]) || [],
      g = M.sc[i],
      c = M.sc[1 - i],
      sc = L.filter((x) => x[3] > 0).sort((a, b) => b[3] - a[3]),
      gk = L.find((x) => x[1] == 'GK'),
      sub = L.filter((x) => x[5] == 1).sort((a, b) => b[2] - a[2] + (b[3] - a[3]))[0],
      low = L.filter((x) => x[2] < 5.6).sort((a, b) => a[2] - b[2])[0],
      mv = M.mmn && L.find((x) => x[0] == M.mmn),
      top = me().sq.slice().sort((a, b) => b.o - a.o)[0];
    const f = { g, c, nw: g <= c ? 1 : 0 };
    if (sc[0]) f.S = sc[0][0];
    if (mv) f.M = mv[0];
    if (gk && gk[2] >= 6.5 && (c <= 1 || gk[2] >= 7)) f.Kw = gk[0];
    if (gk && (c >= 3 || gk[2] < 5.6)) f.Kl = gk[0];
    if (gk) f.K = gk[0];
    if (sub && sub[2] >= 6.5) f.X = sub[0];
    if (low) f.L = low[0];
    if (top) f.P = top.n;
    return f;
  } catch (e) {
    return {};
  }
}
// Vérifie qu'une question est possible avec ces informations.
function pcOk0(Q, f) {
  const n = Q.ne;
  if (!n) return true;
  f = f || {};
  return n == 'sc' ? !!f.S : n == 'mvp' ? !!f.M : n == 'gkw' ? !!f.Kw : n == 'gkl' ? !!f.Kl : n == 'gka' ? !!(f.Kw || f.Kl) : n == 'sub' ? !!f.X : n == 'low' ? !!f.L : n == 'star' ? !!f.P : n == 'inj' ? !!f.J : n == 'nw' ? !!f.nw : true;
}
// Remplace les noms (@O adversaire, @S buteur, @M homme du match, @K gardien, @X remplaçant, @L joueur en difficulté, @P vedette, @J blessé).
function pcTxt(s, o, f) {
  f = f || {};
  return String(s).replace(/@([OSMKXLPJ])/g, (m, x) => (x == 'O' ? o : f[x] || '…'));
}
// ===== CONFÉRENCE DE PRESSE (avant et après chaque match) : fenêtre avec la journaliste Callie Mystic =====
const KALI = 'Callie Mystic';
// Ouvre la conférence de presse : 2 questions tirées au hasard dans la liste de la situation.
function pcOpen(kind, o, k, sc, f) {
  if (typeof V == 'undefined' || !V || V.pc) return;
  const P = kind == 'pre' ? MDP : k == 'V' ? MDW : k == 'D' ? MDL : MDN,
    idx = P.map((x, i) => i).filter((i) => pcOk0(P[i], f)).sort(() => Math.random() - 0.5).slice(0, 2),
    g = [MDP, MDW, MDN, MDL].indexOf(P);
  V.pc = { kind, o, sc, f: f || {}, qs: idx.map((n) => ({ g, n })), i: 0, sel: -1, res: null };
}
// Réponse choisie (avant validation).
function pcSel(j) {
  if (V.pc && !V.pc.res) {
    V.pc.sel = j;
    render();
  }
}
// Valide la réponse : applique les effets et affiche la réaction.
function pcOk(skip) {
  const c = V.pc;
  if (!c || c.res) return;
  const q = c.qs[c.i],
    Q = [MDP, MDW, MDN, MDL][q.g][q.n],
    z = skip ? { l: 'Decline to answer', r: 'You leave the question without a word. The journalist notes your silence.', cf: -1 } : Q.o[c.sel];
  if (!z) return;
  c.res = { l: pcTxt(z.l, c.o, c.f), r: pcTxt(z.r, c.o, c.f), fx: mdEff(z, c.f) };
  skXp(2);
  save();
  render();
}
// Question suivante, ou retour au jeu.
function pcNext() {
  const c = V.pc;
  if (!c) return;
  if (c.i + 1 < c.qs.length) {
    c.i++;
    c.sel = -1;
    c.res = null;
  } else V.pc = null;
  render();
}
// Portrait de la journaliste : place pour l'image « img/callie_mystic.jpg » (si elle est ajoutée), sinon silhouette d'origine.
function kaliAv() {
  return `<div class="pcav"><svg viewBox="0 0 100 130" aria-hidden="true"><defs><linearGradient id="pcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5cff"/><stop offset="1" stop-color="#2b2f6b"/></linearGradient></defs><rect width="100" height="130" fill="url(#pcg)"/><circle cx="50" cy="48" r="20" fill="#e8c9b0"/><path d="M28 50c0-24 16-30 24-30s22 8 22 30c-4-12-10-16-22-16s-18 4-24 16z" fill="#3a2a5c"/><path d="M12 130c2-28 18-44 38-44s36 16 38 44z" fill="#f2f2f8"/><rect x="66" y="84" width="7" height="22" rx="3.5" fill="#222"/><circle cx="69.500" cy="80" r="7" fill="#ff8a3b"/></svg><img src="img/callie_mystic.jpg" alt="${KALI}" onerror="this.remove()"></div>`;
}
// Fenêtre « équipe adverse » : composition probable et cartes des joueurs (cliquer pour ouvrir la fiche).
// w = 'a' : club de l'autre compétition (mode Ligue + Cup, match de club vu depuis la Cup ou l'inverse).
function opOpen(n, w) {
  V.opw = n;
  V.opa = w == 'a' ? 1 : 0;
  render();
}
function opClose() {
  V.opw = null;
  V.opa = 0;
  render();
}
// Fiche de scouting d'un club (utilisée par la fenêtre adverse et l'onglet Adversaires).
function scoutBody(t, modal, Wd) {
  try {
    if (!t.lu || t.lu.length != slots(t.form).length) autoLU(t);
    // Compositions déjà enregistrées avec un joueur au mauvais poste (gardien en champ, ou l'inverse) : on les refait (équipes adverses seulement).
    else if (t !== me() && slots(t.form).some((q, k) => t.sq[t.lu[k]] && (q == 'GK') != (t.sq[t.lu[k]].p == 'GK'))) autoLU(t);
  } catch (e) {}
  const sl = slots(t.form),
    col = (q) => ({ GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' })[q] || '#888',
    card = (p) => pc(p, '', 'prof(\'nm\',this.dataset.n)').replace('<div class="pc ', `<div data-n="${mkEsc(p.n)}" class="pc `).replace(/onclick="event\.stopPropagation\(\);prof\('sq',\d+\)"/, `data-n="${mkEsc(p.n)}" onclick="event.stopPropagation();prof('nm',this.dataset.n)"`),
    line = (q) =>
      `<div class="opl">${sl
        .map((x, k) => (x == q ? t.sq[t.lu[k]] : null))
        .filter(Boolean)
        .map((p) => `<span class="opp" data-n="${mkEsc(p.n)}" onclick="prof('nm',this.dataset.n)" style="border-color:${col(p.p)}"><b>${p.o}</b><span>${p.n}</span></span>`)
        .join('')}</div>`,
    xi = new Set(t.lu.map((i) => t.sq[i]).filter(Boolean)),
    bench = t.sq.filter((p) => p && !xi.has(p));
  const avg = Math.round(t.lu.reduce((a, i) => a + ((t.sq[i] || {}).o || 0), 0) / Math.max(1, t.lu.length));
  const rk = ((Wd || S).teams || [])
      .filter((x) => Wd || S.ctx == 'C' || (!x.nat && dvOf(x) == dvOf(t)))
      .sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf),
    pos = rk.indexOf(t) + 1,
    PRL = ['Low', 'Medium', 'High'],
    sty = TSTY[t.sty || 0] || TSTY[0],
    fs = fsOf(t);
  let nx = null,
    lst = null;
  try {
    const cl = calList().filter((e) => e.opp === t && e.c != 'N');
    nx = cl.find((e) => !e.played);
    lst = cl.filter((e) => e.played && e.my != null).pop();
  } catch (e) {}
  const key = t.lu
      .map((i) => t.sq[i])
      .filter(Boolean)
      .sort((a, b) => b.o - a.o)
      .slice(0, 3),
    sc = t.sq
      .filter((p) => p && (p.g || 0) > 0)
      .sort((a, b) => (b.g || 0) - (a.g || 0))
      .slice(0, 3),
    ch = (p, x) =>
      `<span class="opp" data-n="${mkEsc(p.n)}" onclick="prof('nm',this.dataset.n)" style="border-color:${col(p.p)}"><b>${p.o}</b><span>${p.n}${x ? ' · ' + x : ''}</span></span>`,
    kv = (k, v) => `<div class="scv"><span>${k}</span><b>${v}</b></div>`,
    ins = INS.filter((i) => INS_MAIN.includes(i.k))
      .map((i) => kv(i.l.replace(/ \(.*\)/, ''), i.o[tiV(t, i.k)]))
      .join('');
  return `<div class="ctl" style="justify-content:space-between;align-items:flex-start"><div><b style="font-size:20px">${t.em} ${t.name}</b><div class="mu">${pos}${pos % 10 == 1 && pos % 100 != 11 ? 'st' : pos % 10 == 2 && pos % 100 != 12 ? 'nd' : pos % 10 == 3 && pos % 100 != 13 ? 'rd' : 'th'} · ${t.pts} pts (${t.w || 0}W ${t.d || 0}D ${t.l || 0}L) · diff. ${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga} · starting XI average rating ${avg} ${chForm(t)}</div></div>${modal ? '<button onclick="opClose()">✕ Close</button>' : ''}</div><div class="scm">${nx ? `<span>📅 Next fixture: <b>${fmtDay(nx.day)}</b> (${nx.c == 'C' ? 'Cup, ' + GEN : (nx.h ? 'at home' : 'away') + ', League'})</span>` : '<span class="mu">No more fixtures scheduled.</span>'}${lst ? `<span>Last meeting: ${lst.my}-${lst.op}</span>` : ''}</div><h3 style="margin:12px 0 6px">Tactics ${hp('scout')}</h3><div class="scg">${kv('Academy', t.form)}${kv('Without the ball', fs)}${kv('Mentality', MENT[t.m ?? 1])}${kv('Pressing', PRL[t.pr ?? 1])}${kv('Style', sty.n)}${ins}</div><h3 style="margin:12px 0 6px">Players to watch</h3><div class="opl" style="justify-content:flex-start">${key.map((p) => ch(p, p.p)).join('')}${sc.map((p) => ch(p, p.g + ' goal' + (p.g > 1 ? 's' : ''))).join('')}</div><h3 style="margin:12px 0 6px">Likely line-up</h3><div class="opf">${['ATT', 'MID', 'DEF', 'GK'].map(line).join('')}</div><h3 style="margin:14px 0 6px">Players (tap a card to open his profile)</h3><div class="pg${V.vw == 'l' ? ' l' : ''}">${[...xi, ...bench].map(card).join('')}</div>`;
}
function opBox() {
  if (!V || !V.opw || V.pf || !S) return '';
  const Wd = V.opa && S.alt ? S.alt : S,
    t = (Wd.teams || []).find((x) => x.name == V.opw);
  if (!t) return '';
  return `<div class="mo opm" onclick="if(event.target===this)opClose()"><div class="card opc2">${scoutBody(t, 1, Wd)}</div></div>`;
}
// Onglet « Adversaires » : recherche de clubs et de joueurs, fiche complète avec tactiques, à tout moment.
function advView() {
  // Ta division d'abord, puis les autres de la plus haute à la plus basse.
  const dvK = (t) => (dvOf(t) == dvOf(me()) ? 0 : dvOf(t));
  const q = (V.adq || '').trim().toLowerCase(),
    rk = S.teams
      .map((t, i) => [t, i])
      .filter(([t]) => S.ctx == 'C' || !t.nat)
      .sort((a, b) => (S.ctx == 'C' ? 0 : dvK(a[0]) - dvK(b[0])) || b[0].pts - a[0].pts || b[0].gf - b[0].ga - (a[0].gf - a[0].ga) || b[0].gf - a[0].gf),
    my = me();
  // Place de chaque club dans sa division (Ligue), ou dans le classement de la Cup.
  const dpos = new Map();
  rk.forEach(([t], i) => dpos.set(t, S.ctx == 'C' ? i : rk.filter(([x], j) => j < i && dvOf(x) == dvOf(t)).length));
  let nx = null;
  try {
    nx = calList().find((e) => !e.played && e.c != 'N');
  } catch (e) {}
  const L = rk
    .map(([t]) => ({ t, k: dpos.get(t), hit: q ? t.sq.filter((p) => p && p.n.toLowerCase().includes(q)).map((p) => p.n) : [] }))
    .filter((r) => r.t !== my && (!q || r.t.name.toLowerCase().includes(q) || r.hit.length));
  let sel = S.teams.find((x) => x.name == V.adt && x !== my);
  if (!sel) sel = (nx && nx.opp && nx.opp !== my && S.teams.includes(nx.opp) ? nx.opp : null) || (L[0] && L[0].t);
  const rows =
    L.map(
      (r, i) =>
        // Titre de division au début de chaque division (Ligue).
        `${S.ctx != 'C' && (!i || dvOf(L[i - 1].t) != dvOf(r.t)) ? `<div class="adh">${dvName(dvOf(r.t))}</div>` : ''}<div class="adr ${sel === r.t ? 'sel' : ''}" onclick="V.adt=this.dataset.n;render()" data-n="${mkEsc(r.t.name)}"><span class="chnu">${r.k + 1}</span><span class="adn">${r.t.em} <b>${r.t.name}</b>${nx && nx.opp === r.t ? ' <small class="mreq">Next</small>' : ''}${r.hit.length ? `<small class="mu"> → ${r.hit.slice(0, 3).join(', ')}</small>` : ''}</span><span class="mu">${r.t.pts} pts</span>${chForm(r.t)}</div>`,
    ).join('') || '<div class="mu" style="padding:14px">No club or player matches.</div>';
  return `<div class="fvw"><div class="adg"><div class="card adl"><div class="ctl" style="justify-content:space-between"><b>🔎 Opponents ${hp('adv')}</b></div><input class="adq" placeholder="Club or player…" value="${mkEsc(V.adq || '')}" onchange="V.adq=this.value;render()"><div class="adrs">${rows}</div></div><div class="card adc">${sel ? scoutBody(sel, 0) : '<div class="mu">No clubs.</div>'}</div></div></div>`;
}
function pcBox() {
  const c = typeof V != 'undefined' && V && V.pc;
  if (!c || !S) return '';
  const q = c.qs[c.i],
    Q = [MDP, MDW, MDN, MDL][q.g][q.n],
    last = c.i + 1 >= c.qs.length,
    qt = pcTxt(Q.q, c.o, c.f);
  const body = c.res
    ? `<div class="pcyou"><small>Your answer</small>${c.res.l}</div><div class="pcr"><b>${KALI}</b> ${c.res.r}</div>${c.res.fx.length ? `<div class="pcfx">${c.res.fx.map((f) => `<span>${f}</span>`).join('')}</div>` : '<div class="mu" style="margin:6px 0">No notable effect.</div>'}<div class="ctl" style="justify-content:flex-end;margin-top:10px"><button class="p" onclick="pcNext()">${last ? 'Back to the game' : 'Next question'}</button></div>`
    : `<div class="pco">${Q.o.map((z, j) => `<button class="${c.sel == j ? 'on' : ''}" onclick="pcSel(${j})">${pcTxt(z.l, c.o, c.f)}</button>`).join('')}</div><div class="ctl" style="justify-content:space-between;margin-top:10px"><button onclick="pcOk(1)" title="Don't answer (−1 board confidence)">Decline</button><button class="p" onclick="pcOk()" ${c.sel < 0 ? 'disabled' : ''}>Confirm the answer</button></div>`;
  return `<div class="mo pcm"><div class="card pcc"><div class="pch"><b>🎙️ Press conference</b><span class="mu">${c.kind == 'pre' ? 'Before the match' : 'After the match'} against ${c.o}${c.sc ? ' (' + c.sc + ')' : ''} · Arcadia News · question ${c.i + 1}/${c.qs.length}</span></div><div class="pcb">${kaliAv()}<div class="pcq"><div class="pcn">${KALI}<small>Journalist · Arcadia News</small></div><div class="pcbb">${qt}</div></div></div>${body}</div></div>`;
}
// Applique les effets d'une réponse d'interview (moral, confiance du conseil, pari) et renvoie leur liste lisible.
function mdEff(z, f) {
  const t = me(),
    fx = [],
    bz = mgb('iv'),
    zm = z.mo > 0 ? z.mo + bz : z.mo,
    zc = z.cf > 0 ? z.cf + bz : z.cf;
  if (z.mo) {
    t.sq.forEach((p) => (p.mo = Math.max(0, Math.min(100, (p.mo ?? 60) + zm))));
    fx.push('Morale ' + (zm > 0 ? '+' : '') + zm);
  }
  if (z.cf) {
    S.conf = Math.max(0, Math.min(100, S.conf + zc));
    fx.push('Board confidence ' + (zc > 0 ? '+' : '') + zc);
  }
  if (z.pm && f) {
    const nm = f[z.pm[0]],
      pp = nm && t.sq.find((x) => x.n == nm);
    if (pp) {
      const d = z.pm[1] > 0 ? z.pm[1] + bz : z.pm[1];
      pp.mo = Math.max(0, Math.min(100, (pp.mo ?? 60) + d));
      fx.push('Morale of ' + pp.n + ' ' + (d > 0 ? '+' : '') + d);
    }
  }
  if (z.pr) {
    S.pm = 1;
    fx.push('Bet on victory');
  }
  return fx;
}
// Réponse du joueur à une interview.
function actMd(i, j) {
  const m = S.mail[i];
  if (!m.o) {
    // Réparation d'un mail d'interview sans référence (créé par une version précédente) : on retrouve la question par son titre.
    const g = [MDP, MDW, MDN, MDL].findIndex((P) => P.some((x) => x.t == m.t));
    if (g >= 0) m.o = { g, n: [MDP, MDW, MDN, MDL][g].findIndex((x) => x.t == m.t) };
  }
  const a = m.a[j],
    z = [MDP, MDW, MDN, MDL][m.o.g][m.o.n].o[a[2]],
    fx = mdEff(z);
  m.b += '\n\n→ ' + z.r + (fx.length ? ' (' + fx.join(' · ') + ')' : '');
  m.a = null;
  skXp(2);
  save();
  render();
}
// Envoie, après un match, un mail de presse (parfois) choisi parmi des sujets variés.
function pzMail(k, f) {
  try {
    if (Math.random() > 0.55) return;
    const P = PZ.filter((x) => pcOk0(x, f) && !S.mail.slice(0, 6).some((m) => m.t == x.t));
    if (!P.length) return;
    const x = P[Math.floor(Math.random() * P.length)],
      who = x.k ? f[x.k] || '' : '';
    mail(x.t, x.b(f), x.o.map((z, j) => [z.l, 'pz', PZ.indexOf(x), j, who]));
  } catch (e) {}
}
// Réponse du joueur à un mail de presse varié.
function actPz(i, j) {
  const m = S.mail[i],
    a = m.a[j],
    X = PZ[a[2]],
    z = X && X.o[a[3]];
  if (!z) return;
  const f = {};
  if (X.k) f[X.k] = a[4];
  const fx = mdEff(z, f);
  m.b += '\n\n→ ' + z.r + (fx.length ? ' (' + fx.join(' · ') + ')' : '');
  m.a = null;
  m.r = 1;
  skXp(1);
  save();
  render();
}
// Interview avant match (la veille).
function mdPre() {
  const e = nextEv();
  if (!e || e[0] == 'N' || S.day != e[1] - 1 || S.pmd === e[1]) return;
  if (!nxI()) return; // journée sans match pour vous (exempté) : pas d'interview
  S.pmd = e[1];
  const m = nxI(),
    o = m ? (m.find((x) => x.name != me().name) || m[1]).name : 'the opponent';
  const t = me(),
    st = t.sq.slice().sort((a, b) => b.o - a.o)[0],
    ij = t.sq.filter((p) => p.inj > 0).sort((a, b) => b.o - a.o)[0];
  pcOpen('pre', o, null, null, { P: st && st.n, J: ij && ij.n });
}
// Conséquences d'une interview après le match.
function mdPost(k, g, c, o, f) {
  S.mail.forEach((m) => {
    if (m.pmk && m.a) {
      m.a = null;
      m.b += '\n\n→ You didn\'t reply in time.';
    }
  });
  if (S.pm) {
    S.pm = 0;
    if (k == 'V') {
      S.conf = Math.min(100, S.conf + 4);
      me().sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + 4)));
      mail(
        'Press: promise kept',
        'You had promised victory against ' +
          o +
          ', and you got it. The media praise your self-assurance. (Morale +4 · Board confidence +4)',
      );
    } else {
      S.conf = Math.max(0, S.conf - 4);
      me().sq.forEach((p) => (p.mo = Math.max(0, (p.mo ?? 60) - 3)));
      mail(
        'Press: promise broken',
        'You had promised victory against ' +
          o +
          '. The media don\'t spare you. (Morale −3 · Board confidence −4)',
      );
    }
  }
  // La conférence d'après-match s'ouvre quand le manager clique sur « Continuer » (pas pendant le match).
  S.pcw = { o, k, sc: g + ' - ' + c, f: f || {} };
  pzMail(k, f || {});
}
// Phrase d'objectif de classement.
function obRk() {
  return S.obj == 1 ? 'finish first' : 'finish in the top ' + S.obj + '';
}
// Niveau de difficulté de l'objectif selon le niveau de l'équipe.
function obTier() {
  const rk =
    T.map((t) => t[1])
      .sort((a, b) => b - a)
      .indexOf((T[S.t] || [0, 0])[1]) + 1;
  return rk <= 4 ? 'A' : rk <= 9 ? 'B' : 'C';
}
// Génère les objectifs du conseil pour la saison.
function obGen(first) {
  if (S.ctx == 'C') return;
  const g = S.fx.length,
    tr = obTier(),
    W = Math.ceil(g * (tr == 'A' ? 0.6 : tr == 'B' ? 0.45 : 0.3)),
    has = S.fx.some((d) =>
      d.some(([a, b]) => (a == S.t || b == S.t) && isDerby(S.teams[a].name, S.teams[b].name)),
    ),
    subs = [{ k: 'w', n: W, t: 'Win at least ' + W + ' matches' }];
  if (tr == 'A' && has) subs.push({ k: 'dw', n: 1, t: 'Win at least one derby' });
  else if (tr == 'C') subs.push({ k: 'cf', n: 50, t: 'Finish with at least 50% board confidence' });
  else {
    const c = Math.max(0, Math.round(S.cash / 100) * 100);
    subs.push({ k: 'cash', n: c, t: 'Finish with at least ' + money(c) + ' in the bank' });
  }
  S.ob = { s: S.season, tr, subs, dw: 0 };
  if (!first && S.season > 1)
    mail(
      'Board objectives: season ' + S.season,
      'Odile Marchand passes on the board\'s expectations for this season.\n\n• League position: ' +
        obRk() +
        '.\n' +
        subs.map((x) => '• ' + x.t + '.').join('\n') +
        '\n\nEach secondary objective achieved brings 400 k and +3 confidence; a missed objective costs 2 confidence points.',
    );
}
// Génère les objectifs s'il n'y en a pas.
function obEnsure(first) {
  if (S.ctx == 'C') return;
  if (!S.ob || S.ob.s !== S.season) obGen(first);
}
// Texte des objectifs.
function obTxt() {
  obEnsure(1);
  return S.ob ? '\n' + S.ob.subs.map((x) => '• ' + x.t + ' (400 k).').join('\n') : '';
}
// Valeur actuelle d'un objectif.
function obVal(x) {
  return x.k == 'w' ? me().w : x.k == 'dw' ? S.ob.dw || 0 : x.k == 'cash' ? S.cash : S.conf;
}
// Évalue les objectifs en fin de saison et verse les récompenses.
function obEval() {
  if (S.ctx == 'C' || !S.ob || S.ob.done === S.season) return;
  S.ob.done = S.season;
  let g = 0,
    l = [];
  S.ob.subs.forEach((x) => {
    const ok = obVal(x) >= x.n;
    l.push((ok ? '✔ ' : '✘ ') + x.t);
    if (ok) {
      g++;
      tx('Bonuses', 400);
      S.conf = Math.min(100, S.conf + 3);
    } else S.conf = Math.max(0, S.conf - 2);
  });
  mail(
    'Secondary objectives review',
    l.join('\n') +
      '\n\n' +
      (g
        ? g +
          ' objective' +
          (g > 1 ? 's' : '') +
          ' reached' +
          (g > 1 ? 's' : '') +
          ': bonus of ' +
          money(g * 400) +
          '.'
        : 'No secondary objective achieved: the board is disappointed.'),
  );
}
// Affiche les objectifs du conseil.
function obView() {
  if (S.ctx == 'C')
    return `<h2>Federation objective</h2><div class="card"><div class="row"><span class="nm">Finish in the top 2 of your group</span></div></div>`;
  obEnsure();
  const o = S.ob,
    rk = stdg(grpOf(me())).indexOf(me()) + 1,
    R = (ok, t, v, p) =>
      `<div style="margin:6px 0"><div class="row"><span class="nm">${ok ? '✔' : '○'} ${t}</span><span class="mu">${v}</span>${gg(Math.min(100, Math.round(p * 100)), { size: 48, fs: 34, c: ok ? 'var(--ok)' : '#e0a526' })}</div></div>`;
  return `<h2>Board objectives ${hp('obj')}</h2><div class="card"><div class="mu" style="margin-bottom:4px">Set by Odile Marchand, chair of the board · club profile: ${{ A: 'ambitious', B: 'moderately ambitious', C: 'outsider' }[o.tr]}</div>${R(rk <= S.obj, obRk()[0].toUpperCase() + obRk().slice(1), 'currently ' + rk + (rk % 10 == 1 && rk % 100 != 11 ? 'st' : rk % 10 == 2 && rk % 100 != 12 ? 'nd' : rk % 10 == 3 && rk % 100 != 13 ? 'rd' : 'th'), Math.min(1, S.obj / rk))}${o.subs.map((x) => R(obVal(x) >= x.n, x.t, x.k == 'cash' ? S.cash + ' / ' + x.n : x.k == 'cf' ? S.conf + ' / ' + x.n + ' %' : obVal(x) + ' / ' + x.n, obVal(x) / Math.max(1, x.n))).join('')}</div>`;
}
// Ancienne page Carrière, encore utilisée comme contenu de l'onglet Carrière.
function careerViewOld() {
  const a = S.ach || {},
    pal = S.pal || [];
  return (
    `<div class="card"><b>Board confidence</b>${hp('car1')}<div style="display:flex;justify-content:center;margin-top:4px">${gg(S.conf, { size: 130, fs: 34, c: S.conf < 25 ? '#d33' : 'var(--ok)' })}</div><div class="mu" style="margin-top:6px">Objective: top ${S.obj} · titles: ${S.titles || 0}${S.lc ? ' · last chance used' : ''}</div></div>${obView()}<h2>Honours</h2><div class="card">${pal.length ? '<table><tr><th>Season</th><th>Club</th><th>Rank</th><th>Pts</th><th>Cup</th></tr>' + pal.map((e) => `<tr><td>${e.s}</td><td>${e.club}</td><td>${e.r}</td><td>${e.pts}</td><td>${e.cup || '—'}</td></tr>`).join('') + '</table>' : '<div class="mu">No season finished yet.</div>'}</div><h2>Achievements (${Object.keys(a).length}/${Object.keys(ACH).length})</h2><div class="card">` +
    Object.keys(ACH)
      .map((k) => `<div class="row"><span class="nm">${a[k] ? '🏆' : '🔒'} ${ACH[k]}</span></div>`)
      .join('') +
    '</div>'
  );
}
// Change d'onglet. go2('ov') = Aperçu. Les identifiants des onglets sont dans la fonction shell.
// Bascule du menu latéral : sur PC/tablette large, classique ↔ tiroir (icônes seules) ; sur petit écran, ouvre/ferme le tiroir.
const sbTog = () => {
    if (window.innerWidth > 1024) {
      ST.sbm = ST.sbm ? 0 : 1;
      stSave();
    } else V.sb = !V.sb;
    render();
  },
  go2 = (k) => {
    if (V.m && V.tab == 'match') return; // mode match : pas d'autres menus avant « Continuer »
    V.tab = k;
    V.sb = 0;
    render();
  },
  goLab = () => {
    const e = nextEv();
    if (typeof tcgBusy == 'function' && tcgBusy()) return '🃏 Duel in progress';
    if (typeof arBusy == 'function' && arBusy()) return '🌑 Duel in progress';
    return V.m && !V.m.done
      ? '⚽ Match in progress'
      : !V.m && mailReq().length
        ? '✉️ Reply to the mail (' + mailReq().length + ')'
        : !e
        ? '🏆 End of season'
        : S.day >= e[1]
          ? (e[0] == 'N' ? '🌑 Night evening' : '⚽ Play the match') +
            (S.mode == 'D' && e[0] != S.ctx && e[0] != 'N' ? ' · ' + (e[0] == 'C' ? 'Cup' : 'League') : '')
          : '▶ Continue';
  },
  news = () =>
    S.mail
      .filter((m) => !m.x)
      .slice(0, 6)
      .map((m) => m.t)
      .concat(
        (S.res || []).slice(0, 4).map(([a, b, x, y]) => `${S.teams[a].name} ${x}-${y} ${S.teams[b].name}`),
      )
      .join('   |   ') || 'Welcome to the Galactic League';
// Vrai quand la saison est entièrement terminée (plus aucun match à jouer, champion connu) : il ne reste que « Nouvelle saison ».
function seasonOver() {
  return !!S && !V.m && S.md >= S.fx.length && !nextEv() && (S.ctx != 'C' || (S.cup && S.cup.champ != null));
}
// Bouton principal « Continuer » / « Jouer le match ».
function cont2() {
  if (seasonOver()) return;
  if (typeof tcgBusy == 'function' && tcgBusy()) return; // duel de cartes en cours : le finir d'abord
  if (typeof arBusy == 'function' && arBusy()) return; // duel nocturne en cours : le finir d'abord
  if (V.m && V.m.done) return cont();
  if (V.m) {
    V.tab = 'match';
    return render();
  }
  const e = nextEv();
  if (!e) {
    V.tab = 'table';
    return render();
  }
  if (S.day >= e[1]) return playEv();
  skipDays();
}
// CADRE DE L'APPLICATION : barre latérale (liste des onglets), barre du haut et zone de contenu.
function shell(c) {
  const un = S.mail.filter((m) => m.u && !m.x).length,
    G = [
      [
        'General',
        [
          ['ov', '🧭', 'Overview'],
          ['mail', '✉️', 'Inbox'],
          ['tac', '📋', 'Tactics'],
          ['club', '👥', 'Squad'],
          ['adv', '🔎', 'Opponents'],
          ['cal', '📅', 'Calendar'],
        ],
      ],
      [
        'Club',
        [
          ['mkt', '🔄', S.ctx == 'C' ? 'Call-ups' : 'Transfers'],
          ['car', '🧑‍💼', 'Manager'],
          ['table', '🏆', S.ctx == 'C' ? 'Galactik Cup' : 'League'],
          ['gest', '🏟️', S.ctx == 'C' ? 'Federation management' : 'Club management'],
        ]
          .concat(S.mode == 'C' ? [] : [['form', '🎓', 'Academy']])
          .concat([['ent', '🏋️', 'Training'], ['dc', '🎯', 'Clamp\'s Challenges']])
          .concat([
            ['fin', '💰', 'Finances'],
            ['stat', '📊', 'Statistics'],
            ['gal', '🏅', 'Gallery'],
          ]),
      ],
      [
        'Match and help',
        [['match', '⚽', 'Match']].concat(NBU() ? [['nb', '🌑', NB]] : []).concat(tcgOn() ? [['tcg', '🃏', 'Cards']] : []).concat([
          ['set', '⚙️', 'Settings'],
          ['tuto', '❓', 'Help'],
        ]),
      ],
    ],
    it = G.map(
      ([g, l]) =>
        `<div class="mu sgh" style="padding:10px 14px 2px;text-transform:uppercase;font-size:11px">${g}</div>` +
        l
          .map(
            ([k, i, n]) =>
              `<button class="si ${V.tab == k ? 'on' : ''}" title="${n}${HELP['t_' + k] ? ' — ' + HELP['t_' + k] : ''}" onclick="go2('${k}')"><span class="si1">${i}</span><span class="lb" style="flex:1">${n}</span>${k == 'car' && skPts() > 0 ? `<b class="ch" style="padding:0 7px">${skPts()}</b>` : ''}${k == 'mail' && un ? `<b class="ch" style="padding:0 7px;background:var(--ac2,#d33);color:var(--onac2,#fff)">${un}</b>` : ''}${k == 'tcg' && tcgN() ? `<b class="ch tcgch" title="Boosters to open">${tcgN()}</b>` : ''}</button>`,
          )
          .join(''),
    ).join('');
  const foc = V.tab == 'match' && V.m; // MODE MATCH : plein écran, sans menus, jusqu'au bouton « Continuer »
  if (foc)
    return `<div class="sh foc"><div class="mn"><div class="tb"><img class="cl" src="${S.ctx == 'C' ? LGC : LGL}" alt=""><b class="tbn" style="font-size:17px">${me().em} ${me().name}</b><span style="flex:1"></span>${V.m.done ? '' : `<button onclick="stop();V.menu=1;render()" title="Pauses the match and opens the main menu.">🏠 Menu</button>`}</div><div class="ct">${c}</div></div></div>`;
  return `<div class="sh">${V.sb ? '<div class="sbk" onclick="V.sb=0;render()"></div>' : ''}<aside class="sb ${V.sb ? 'open' : ''}${ST.sbm ? ' mini' : ''}"><div class="sbt"><span class="sbe" onclick="sbeClk()">${me().em}</span><div class="sbn"><b style="${tfont(me().name)}">${me().name}</b>${tsTxt()}</div></div><button class="sbm" data-fk="sbm" data-ic="${ST.sbm ? 1 : 0}" onclick="sbTog()" title="Switch between the classic menu and the drawer (icons only)" aria-label="Collapse or expand the menu"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 4v16" stroke="currentColor" stroke-width="2"/></svg><span class="lb">Collapse the menu</span></button>${S.mode == 'D' ? `<div class="ctl sbsw" style="padding:6px 14px 0"><button class="p" onclick="swapCtx()" ${V.m ? 'disabled' : ''} title="Switch from ${S.ctx == 'C' ? 'the Cup to the League' : 'the League to the Cup'} (not possible during a match)."><span class="si1">⇄</span><span class="lb">${S.ctx == 'C' ? 'Go to the League' : 'Go to the Cup'}</span></button></div>` : ''}${it}<div class="ctl sbft" style="padding:10px 14px"><button onclick="V.sv=1;V.sn='';render()" title="Saves"><span class="si1">💾</span><span class="lb"> Saves</span></button><button onclick="V.menu=1;render()" title="Main menu"><span class="si1">🏠</span><span class="lb"> Menu</span></button></div></aside><div class="mn"><div class="tb"><button class="hb${tcgN() ? ' tcgdot' : ''}" onclick="V.sb=!V.sb;render()" ${tcgN() ? 'title="Boosters to open in the Cards tab"' : ''}>☰</button><img class="cl" src="${S.ctx == 'C' ? LGC : LGL}" alt="${compName(S.ctx || 'L')}" title="${compName(S.ctx || 'L')}"><b class="tbn" style="font-size:17px">${me().em} ${me().name}</b><span class="ch" data-fk="cash">💰 <span class="uxv">${money(S.cash)}</span>${hp('chc')}</span><span class="ch">🏛️ ${S.conf}%${hp('chf')}</span><span class="ch">📅 ${fmtDay(S.day)}${hp('chd')}</span><button class="go" data-fk="go" data-ic="${goLab().replace(/"/g, '')}" onclick="cont2()" ${seasonOver() ? 'disabled title="The season is over: start a new season from the League tab."' : typeof tcgBusy == 'function' && tcgBusy() ? 'disabled title="Finish your card duel before continuing the career."' : typeof arBusy == 'function' && arBusy() ? 'disabled title="Finish your current duel before continuing the career."' : ''}>${goLab()}</button>${hp('go')}</div><div class="ct">${c}</div></div><div class="tk"><span>${news()}</span></div><div class="lgc" aria-hidden="true"></div></div>`;
}
// Dessine une jauge en arc (confiance, moral, note globale…).
function gg(v, o = {}) {
  const mx = o.max || 100,
    f = Math.max(0, Math.min(1, o.f != null ? o.f : v / mx)),
    A0 = 160,
    SP = 220,
    R = 38,
    pt = (a) => [50 + R * Math.cos((a * Math.PI) / 180), 52 + R * Math.sin((a * Math.PI) / 180)],
    arc = (a, b) => {
      const p = pt(a),
        q = pt(b);
      return `M${p[0].toFixed(2)} ${p[1].toFixed(2)}A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
    },
    c = o.c || (f < 0.34 ? '#c9363f' : f < 0.67 ? '#e0a526' : 'var(--ok)'),
    // Jauge en pourcentage : le signe % est ajouté quand la jauge est assez grande pour l'afficher.
    pc = o.t == null && !o.max && (o.size || 110) >= 40 && o.pc !== 0;
  return `<div class="gg" style="width:${o.size || 110}px"${o.tt ? ` title="${o.tt}"` : ''}><svg viewBox="0 8 100 62" aria-hidden="true"><path d="${arc(A0, A0 + SP)}" fill="none" stroke="var(--gt,#4a5578)" stroke-width="8" stroke-linecap="round"/>${f > 0.004 ? `<path d="${arc(A0, A0 + Math.max(1, SP * f))}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>` : ''}<text x="50" y="58" text-anchor="middle" font-size="${Math.round((o.fs || 23))}" font-weight="800" fill="currentColor">${o.t != null ? o.t : Math.round(v)}</text></svg>${o.l ? `<div class="ggl">${o.l}</div>` : ''}</div>`;
}
// Note globale d'une équipe (moyenne des lignes).
const tRate = (x) => {
  try {
    if (!x || !x.sq || !x.lu) return null;
    const q = str(x);
    return Math.round((q.gk + q.d + q.mid + q.a) / 4);
  } catch (e) {
    return null;
  }
};
// Contenu de l'encadré « Résultats des autres matchs » de l'Aperçu.
function resCard() {
  try {
    const L = S.lr;
    if (S.ctx == 'C' || !L || L.sn != S.season || !L.r.length)
      return '<div class="mu">No results yet.</div>';
    const r = L.r
      .slice()
      .sort((a, b) => b[6] - a[6])
      .slice(0, 6);
    return `<div class="mu" style="font-size:11px;text-transform:uppercase;margin-bottom:2px">Matchday ${L.md + 1}</div>${r.map((x) => `<div class="row" style="padding:3px 0;gap:6px"><span class="nm" style="flex:1;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x[0]} ${x[1]}</span><b style="flex:none">${x[2]} - ${x[3]}</b><span class="nm" style="flex:1;font-size:13px;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x[4]} ${x[5]}</span></div>`).join('')}`;
  } catch (e) {
    return '';
  }
}
// PAGE « APERÇU » : boîte de réception, prochain match, résultats, championnat, transferts,
// manager, installations, vedette.
function ovView() {
  const t = me(),
    W = (ti, go, b, ga) =>
      `<div class="card w-${ga}" style="--ga:${ga}"><div class="ctl" style="justify-content:space-between"><b>${ti}</b>${go && HELP['w_' + go] ? hp('w_' + go) : ''}${go ? `<button style="padding:2px 8px" onclick="go2('${go}')">›</button>` : ''}</div>${b}</div>`,
    ms =
      S.mail
        .map((m, i) => [m, i])
        .filter(([m]) => !m.x)
        .slice(0, 4)
        .map(
          ([m, i]) =>
            `<div class="row ${m.u ? 'st' : ''}" onclick="S.mail[${i}].u=0;V.mo=${i};go2('mail')"><span class="nm">${m.u ? '● ' : ''}${m.t}</span><span class="mu">MD${m.d}</span></div>`,
        )
        .join('') || '<div class="mu">No messages.</div>',
    o =
      S.ctx == 'C'
        ? stdg(grpOf(me())).map((x) => [x, S.teams.indexOf(x)])
        : // Ligue : seulement les clubs de la division du joueur (classement de sa division).
          S.teams
            .map((x, i) => [x, i])
            .filter(([x]) => !x.nat && dvOf(x) == dvOf(t))
            .sort((a, b) => b[0].pts - a[0].pts || b[0].gf - b[0].ga - (a[0].gf - a[0].ga)),
    rk = o.findIndex((z) => z[1] == S.t),
    lo = Math.max(0, Math.min(o.length - 6, rk - 2)),
    sl = (lo > 0 ? [0].concat([1, 2, 3, 4, 5].map((k) => lo + k)) : [0, 1, 2, 3, 4, 5]).filter(
      (j) => j < o.length,
    ),
    st = sl
      .map((j, n) => {
        const [x, i] = o[j];
        return (
          (n == 1 && j > 1
            ? '<tr><td colspan="4" class="mu" style="text-align:center;line-height:.6">⋯</td></tr>'
            : '') +
          `<tr data-fk="tm:${x.name}" class="${i == S.t ? 'me' : ''}"><td>${j + 1}</td><td>${x.em} ${x.name}${ft(x.name)}</td><td>${x.pl}</td><td>${x.pts}</td></tr>`
        );
      })
      .join(''),
    star = t.sq.slice().sort((a, b) => b.o - a.o)[0],
    ofr =
      S.mail
        .filter((m) => m.a && !m.x)
        .slice(0, 3)
        .map(
          (m) =>
            `<div class="row" onclick="V.mo=${S.mail.indexOf(m)};go2('mail')"><span class="nm">${m.t}</span></div>`,
        )
        .join('') || '<div class="mu">No pending offers.</div>';
  const ev = nextEv(),
    nk = ev && ev[0] != 'N' ? nxK(ev[0]) : null,
    nm = !ev ? null : ev[0] == 'N' ? nxI() : nk ? [nk.D.teams[nk.m[0]], nk.D.teams[nk.m[1]]] : null,
    // Journée actuelle sans match pour vous (exempté) : on affiche votre prochain vrai match.
    exm = nk && nk.k > (nk.D.md || 0),
    nkk = nk ? nk.k : 0;
  let nxt;
  if (nm) {
    const r0 = tRate(nm[0]),
      r1 = tRate(nm[1]),
      rc = (a, b) =>
        a == null
          ? ''
          : `<div class="rc" style="--c:${a > b ? 'var(--ok)' : a < b ? '#e0a526' : 'var(--ac)'}">${a}</div>`,
      D = ev[0] != S.ctx && S.alt && ev[0] != 'N' ? S.alt : S,
      myT = D.teams[D.t],
      // Seul l'adversaire est cliquable (jamais votre équipe, ni le duel nocturne).
      opk = (x) => ev[0] != 'N' && x !== myT && !!(D.teams || []).includes(x),
      up = [];
    if (ev[0] != 'N')
      for (let k = nkk + 1; k <= nkk + 3 && k < D.fx.length; k++) {
        const m = D.fx[k].find(([h, b]) => h == D.t || b == D.t);
        if (m) {
          const h = m[0] == D.t,
            op = D.teams[h ? m[1] : m[0]];
          up.push(
            `<div class="row" style="padding:3px 0"><span class="nm">${op.em} ${op.name}</span><span class="mu">${ev[0] == 'C' ? 'Genesis' : h ? 'H' : 'A'} · ${fmtDay(dOf(ev[0], k))}</span></div>`,
          );
        }
      }
    nxt = `<div class="mu" style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:6px"><span>${(S.mode == 'D' && ev[0] != 'N') || S.ctx == 'C' ? compName(ev[0]) : ev[0] == 'N' ? 'Night evening' : compName(ev[0])}</span><span>${ev[0] == 'N' ? 'Duel' : 'Matchday ' + (nkk + 1) + '/' + D.fx.length}</span><span>${fmtDay(ev[0] == 'N' ? ev[1] : dOf(ev[0], nkk))}</span>${ev[0] == 'N' ? '' : `<span class="nxh ${ev[0] == 'C' ? 'gs' : nm[0] === myT ? 'dm' : 'ex'}">${ev[0] == 'C' ? GEN : nm[0] === myT ? 'At home' : 'Away'}</span>`}</div><div class="nxw"><div class="nxm"><div class="nxt${opk(nm[0]) ? ' opc' : ''}"${opk(nm[0]) ? ` data-n="${mkEsc(nm[0].name)}" data-w="${D === S ? '' : 'a'}" onclick="opOpen(this.dataset.n,this.dataset.w)" role="button" title="View the line-up of ${nm[0].name}"` : ''}><div class="cr">${nm[0].em}</div>${rc(r0, r1)}<b>${nm[0].name}</b></div><div class="nxv">${isDerby(nm[0].name, nm[1].name) ? '<span class="mu">Derby</span><br>' : ''}VS</div><div class="nxt${opk(nm[1]) ? ' opc' : ''}"${opk(nm[1]) ? ` data-n="${mkEsc(nm[1].name)}" data-w="${D === S ? '' : 'a'}" onclick="opOpen(this.dataset.n,this.dataset.w)" role="button" title="View the line-up of ${nm[1].name}"` : ''}><div class="cr">${nm[1].em}</div>${rc(r1, r0)}<b>${nm[1].name}</b></div></div>${up.length ? `<div class="nxu"><div class="mu" style="text-transform:uppercase;font-size:11px">Next opponents</div>${up.join('')}</div>` : ''}</div>${exm ? `<div class="mu" style="margin-top:6px">Matchday ${(D.md || 0) + 1} (${fmtDay(ev[1])}): your team has a bye and is resting.</div>` : ''}`;
  } else nxt = '<div class="mu">Season over: check the table and start the Cup.</div>';
  const inst = [
      ['Stadium', S.st + '/' + STMAX, S.st / STMAX],
      [
        'Shop',
        Object.values(S.mer).reduce((a, b) => a + b, 0) + '/20',
        Object.values(S.mer).reduce((a, b) => a + b, 0) / 20,
      ],
      ['Sponsors', S.sps.length + '/3', S.sps.length / 3],
      ...Object.keys(S.staff).map((k) => [NS[k][0], S.staff[k] + '/5', S.staff[k] / 5]),
    ],
    av = inst.reduce((a, x) => a + x[2], 0) / inst.length,
    mo = Math.round(t.sq.reduce((a, p) => a + (p.mo ?? 60), 0) / Math.max(1, t.sq.length));
  return (
    `<div class="fmg wide">` +
    W('Inbox', 'mail', ms, 'inb') +
    W('Other results', '', resCard(), 'res') +
    W('Next match', 'club', nxt, 'nxt') +
    W(
      S.ctx == 'C' ? 'Galactik Cup' : 'League',
      'table',
      (S.ctx == 'C' ? '' : `<div class="ovdv"><b>${dvName(dvOf(t))}</b><span>${dvRank(dvOf(t))} · ${o.length} clubs</span></div>`) +
        `<div class="ovt"><img class="tl" src="${S.ctx == 'C' ? LGC : LGL}" alt=""><table><tr><th>#</th><th>Team</th><th>P</th><th>Pts</th></tr>${st}</table></div>`,
      'cha',
    ) +
    W(
      'Transfers and offers',
      'mkt',
      ovNeg() + (ovNeg() && ofr.includes('No pending offers') ? '' : ofr) + `<div class="mu" style="margin-top:6px">Budget: ${money(S.cash)}</div>`,
      'tra',
    ) +
    W(
      'Manager',
      'car',
      `<div class="ctl" style="justify-content:space-around;flex-wrap:nowrap">${gg(S.conf, { l: 'Confidence', size: 116 })}${gg(mo, { l: 'Morale', size: 116 })}</div><div class="mu" style="margin-top:6px;text-align:center">Objective: top ${S.obj} · titles: ${S.titles || 0} · ${['Easy', 'Normal', 'Hard'][S.df ?? 1]}</div>`,
      'mgr',
    ) +
    W(
      'Facilities',
      'gest',
      `<div class="ctl" style="flex-wrap:nowrap;gap:10px;align-items:center">${gg(0, { f: av, t: (av * 5).toFixed(1).replace('.0', ''), l: 'Overall rating', size: 104 })}<div style="flex:1;min-width:0">${inst.map(([a, b]) => `<div class="row" style="padding:2px 4px"><span class="nm">${a}</span><b>${b}</b></div>`).join('')}</div></div>`,
      'ins',
    ) +
    W(
      'Featured',
      'club',
      star
        ? `<div class="pg" style="grid-template-columns:96px">${pcC(star, '', `pick(${t.sq.indexOf(star)})`)}</div>`
        : '',
      'fea',
    ) +
    W(S.ctx == 'C' ? ovT('Ma saison en Cup', 'My Cup season') : dvOf(t) == 1 ? ovT('Course au titre', 'Title race') : ovT('Course à la montée', 'Promotion race'), 'table', ovRace(t), 'sai') +
    W(ovT('Alertes de l’effectif', 'Squad alerts'), 'club', ovAlert(t), 'ale') +
    '</div>'
  );
}
// Aperçu — « Course à la montée » : place et écarts, licence pour monter, quota d'étrangers,
// objectif du board et forme récente. Tout ce qui décide de la fin de saison, en un coup d'œil.
// (Textes en français et en anglais directement ici : ovT(fr, en).)
const ovT = (fr, en) => (LANG() == 'en' ? en : fr);
const ovPl = (n, fr, en) => n + ' ' + ovT(fr, en) + (n > 1 ? 's' : '');
const ovOrd = (k) => (LANG() == 'en' ? `${k}<sup>${k % 10 == 1 && k != 11 ? 'st' : k % 10 == 2 && k != 12 ? 'nd' : k % 10 == 3 && k != 13 ? 'rd' : 'th'}</sup>` : `${k}<sup>${k == 1 ? 'er' : 'e'}</sup>`);
function ovRace(t) {
  const tile = (l, v, sub, st) => `<div class="ovr ${st || ''}"><small>${l}</small><b>${v}</b><span>${sub}</span></div>`,
    fm = (t.fm || []).slice(-5),
    nv = fm.filter((x) => x == 'V').length,
    form = tile(
      ovT('Forme', 'Form'),
      fm.length ? `<span class="ovfm">${fm.map((x) => `<i class="f${x}">${LANG() == 'en' ? { V: 'W', N: 'D', D: 'L' }[x] : x}</i>`).join('')}</span>` : '—',
      fm.length ? ovT(`${ovPl(nv, 'victoire', 'win')} sur les ${fm.length} derniers matchs`, `${nv} win${nv > 1 ? 's' : ''} in the last ${fm.length} matches`) : ovT('Aucun match joué', 'No match played'),
    );
  const obj = S.obj || 0,
    objT = (k) =>
      tile(
        ovT('Objectif du board', 'Board objective'),
        obj ? 'top ' + obj : '—',
        obj ? (k + 1 <= obj ? ovT('Atteint pour l’instant', 'Reached for now') : ovT(`À ${ovPl(k + 1 - obj, 'place', 'place')} de l’objectif`, `${k + 1 - obj} place${k + 1 - obj > 1 ? 's' : ''} short`)) : '',
        obj ? (k + 1 <= obj ? 'ovr-g' : 'ovr-b') : '',
      );
  if (S.ctx == 'C') {
    const o = stdg(grpOf(t)),
      k = o.indexOf(t);
    return `<div class="ovrg">${tile(ovT('Poule', 'Group'), k >= 0 ? `${ovOrd(k + 1)} ${ovT('sur', 'of')} ${o.length}` : '—', `${t.pts || 0} pts`)}${objT(k)}</div>`;
  }
  const d = dvOf(t),
    o = dvTeams(d).sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf),
    k = o.indexOf(t),
    n = o.length,
    pts = (i) => (o[i] ? o[i].pts : 0),
    pp = (x) => x + ' pt' + (x > 1 ? 's' : ''),
    up = d > 1,
    dn = d < DVN,
    inUp = up && k < DVUP,
    inDn = dn && k >= n - DVDN;
  let gap, gst;
  if (d == 1) {
    gap = k == 0 ? ovT(`Leader, ${pp(t.pts - pts(1))} d’avance`, `Leader, ${pp(t.pts - pts(1))} clear`) : ovT(`À ${pp(pts(0) - t.pts)} du leader`, `${pp(pts(0) - t.pts)} behind the leader`);
    gst = k == 0 ? 'ovr-g' : '';
  } else if (inUp) {
    const a = t.pts - pts(DVUP);
    gap = ovT(`Zone de montée, ${pp(a)} d’avance sur le ${DVUP + 1}ᵉ`, `Promotion zone, ${pp(a)} ahead of ${DVUP + 1}th`);
    gst = 'ovr-g';
  } else if (inDn) {
    const a = pts(n - DVDN - 1) - t.pts;
    gap = ovT(`Zone de descente, à ${pp(a)} du maintien`, `Relegation zone, ${pp(a)} from safety`);
    gst = 'ovr-b';
  } else gap = ovT(`À ${pp(pts(DVUP - 1) - t.pts)} de la zone de montée`, `${pp(pts(DVUP - 1) - t.pts)} from the promotion zone`);
  // Licence de la division du dessus (stade et budget, mesurés juste après le dernier match).
  let lic;
  if (up) {
    const L = LIC[d - 1],
      a = S.st >= L.st,
      b = S.cash >= L.b;
    lic = tile(
      ovT('Licence ', 'Licence ') + dvName(d - 1),
      a && b ? ovT('Obtenue', 'Granted') : ovT('Manquante', 'Missing'),
      `<em class="ovl ${a ? 'y' : 'n'}">${ovT('Stadium', 'Stadium')} ${S.st} / ${L.st}</em><em class="ovl ${b ? 'y' : 'n'}">Budget ${money(S.cash)} / ${money(L.b)}</em>`,
      a && b ? 'ovr-g' : 'ovr-b',
    );
  } else lic = tile(ovT('Licence', 'Licence'), ovT('Sommet', 'Top'), ovT('Plus haute division de la Ligue', 'Highest division of the League'), 'ovr-g');
  const fq = lgFgN(t),
    q = lgQuota(t);
  return `<div class="ovrg">${tile(ovT('Table', 'Standing'), `${ovOrd(k + 1)} ${ovT('sur', 'of')} ${n}`, `${t.pts} pts · ${gap}`, gst)}${lic}${tile(
    ovT('Étrangers', 'Foreign players'),
    `${fq} / ${q}`,
    fq > q ? ovT('Quota dépassé : mettez un joueur en réserve', 'Quota exceeded: move a player to the reserves') : fq == q ? ovT('Quota atteint', 'Quota reached') : ovT(`Encore ${ovPl(q - fq, 'place', 'place')}`, `${q - fq} spot${q - fq > 1 ? 's' : ''} left`),
    fq > q ? 'ovr-b' : '',
  )}${objT(k)}${form}</div>`;
}
// Aperçu — « Alertes de l'effectif » : seulement ce qui demande une action (blessés, suspendus,
// contrats qui se terminent, moral bas, fatigue). Chaque ligne ouvre la fiche du joueur.
function ovAlert(t) {
  const L = [],
    mt = (n) => n + ' match' + (n > 1 ? (LANG() == 'en' ? 'es' : 's') : '');
  t.sq.forEach((p, i) => {
    if (!p) return;
    if (p.inj > 0) L.push([0, i, p, 'inj', ovT('Blessé', 'Injured'), mt(p.inj)]);
    if (p.sus > 0) L.push([1, i, p, 'sus', ovT('Suspendu', 'Suspended'), mt(p.sus)]);
    if (p.ct != null && p.ct <= 1) L.push([2, i, p, 'ct', ovT('Contrat', 'Contract'), ovT('dernière saison', 'last season')]);
    if ((p.mo ?? 60) < 35) L.push([3, i, p, 'mo', ovT('Morale', 'Morale'), `${Math.round(p.mo)} / 100`]);
    if ((p.e ?? 100) < 60) L.push([4, i, p, 'en', ovT('Fatigue', 'Tired'), ovT(`énergie ${Math.round(p.e)} %`, `energy ${Math.round(p.e)}%`)]);
  });
  if (S.ctx != 'C' && lgFgN(t) > lgQuota(t)) L.unshift([-1, -1, null, 'qt', 'Quota', ovT(`${lgFgN(t)} étrangers pour ${lgQuota(t)} autorisés`, `${lgFgN(t)} foreign players for ${lgQuota(t)} allowed`)]);
  if (!L.length) return `<div class="ovok"><i class="ovk ovk-y">✓</i>${ovT('Rien à signaler : effectif au complet et en forme.', 'Nothing to report: full squad, all fit.')}</div>`;
  L.sort((a, b) => a[0] - b[0]);
  const m = L.length - 5;
  return (
    L.slice(0, 5)
      .map(([, i, p, c, l, x]) =>
        p
          ? `<div class="row ova" data-fk="pl:${String(p.n).replace(/"/g, '&quot;')}" onclick="prof('sq',${i})"><span class="ovt2 al-${c}">${l}</span><span class="nm">${p.n}</span><span class="mu">${x}</span></div>`
          : `<div class="row ova" onclick="go2('club')"><span class="ovt2 al-${c}">${l}</span><span class="nm">${x}</span></div>`,
      )
      .join('') + (m > 0 ? `<div class="mu" style="margin-top:4px">+ ${ovT(`${m} other${m > 1 ? 's' : ''} alerte${m > 1 ? 's' : ''}`, `${m} more alert${m > 1 ? 's' : ''}`)}</div>` : '')
  );
}
// Couleur d'accent de chaque équipe (thème de l'interface).
const ACC = {
  'Snow Kids': '#5cc8ff',
  Shadows: '#9b6bff',
  'Team Paradisia': '#ff5fb0',
  Lightnings: '#ffd23f',
  Wambas: '#46e08a',
  Rykers: '#ff9a3d',
  Xenons: '#ff5a36',
  'Tigres Rouges': '#ff4d5e',
  Pirates: '#c9a227',
  Elektras: '#33e0ff',
  Cyclopes: '#2ee6c0',
  'Vortex': '#e4338f',
  Technodroids: '#a9bccf',
  'Comet': '#d65cff',
  Quasars: '#ffc83d',
  Echoes: '#c58bff',
  Nocturnes: '#7c8cff',
  Cumulus: '#9fb4d9',
  Magmas: '#ff7a1f',
  Titans: '#d98a45',
  Mirage: '#e8b04a',
};
// COULEURS DES MAILLOTS de chaque équipe : [couleur principale, couleur secondaire]. Modifier ici
// pour changer les couleurs d'une équipe.
const PAL = {
    'Snow Kids': ['#6579ae', '#d71921'],
    Shadows: ['#000000', '#94c152'],
    'Team Paradisia': ['#d71921', '#ffffff'],
    'Vortex': ['#0fa882', '#e4338f'],
    Xenons: ['#566a44', '#6942ac'],
    Lightnings: ['#1d506e', '#c9f7f6'],
    Wambas: ['#f5f75b', '#8c2e22'],
    Rykers: ['#9b8889', '#e08436'],
    'Tigres Rouges': ['#d71921', '#000000'],
    Pirates: ['#061a25', '#346c85'],
    Elektras: ['#110cd9', '#f68c03'],
    Cyclopes: ['#ffffff', '#d71921'],
    Technodroids: ['#07242e', '#ceb524'],
    'Comet': ['#5b2fc9', '#ffb703'],
    Quasars: ['#12122b', '#ffc83d'],
    Echoes: ['#6a45c8', '#ff8fd0'],
    Nocturnes: ['#2a1b4a', '#c9ccd8'],
    Cumulus: ['#5f6b82', '#ffd23f'],
    Magmas: ['#1c1612', '#ff7a1f'],
    Titans: ['#5a5f6b', '#c97a3a'],
    Mirage: ['#d9a441', '#7a3b1d'],
  },
  hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  rh = (a) =>
    '#' +
    a
      .map((v) =>
        Math.round(Math.max(0, Math.min(255, v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join(''),
  mx = (a, b, t) => rh(hx(a).map((v, i) => v * (1 - t) + hx(b)[i] * t)),
  lm = (h) => {
    const c = hx(h).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  },
  cr = (a, b) => {
    const x = lm(a),
      y = lm(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  },
  ens = (c, bg, m) => {
    let k = 0;
    m = m || 4.5;
    while (cr(c, bg) < m && k++ < 14) c = mx(c, '#ffffff', 0.12);
    return c;
  };
// Copie des couleurs d'origine.
const PAL0 = JSON.parse(JSON.stringify(PAL));
// Fabrique tout le thème de couleurs de l'interface à partir de deux couleurs.
function palette(P) {
  const D = P[0],
    X = P[1],
    base = lm(D) > 0.5 ? (lm(X) > 0.5 ? '#3a3f5c' : X) : D,
    bg = mx(base, '#05070d', 0.9),
    card = mx(base, '#05070d', 0.8),
    sb = mx(base, '#05070d', 0.5),
    tx = '#eef1f8',
    cand = [D, X].map((c) => [c, cr(c, bg)]).sort((a, b) => b[1] - a[1]),
    ac = ens(cand[0][0], bg);
  return {
    '--bg': bg,
    '--card': card,
    '--bd': mx(card, '#ffffff', 0.2),
    '--sb': sb,
    '--tx': tx,
    '--mu': mx(tx, bg, 0.45),
    '--ac': ac,
    '--onac': cr(ac, '#0b0f1a') > cr(ac, '#ffffff') ? '#0b0f1a' : '#ffffff',
    '--hi': mx(bg, ac, 0.2),
    '--dm': ens(D, sb, 3),
    '--ac2': ens(cand[1][0], sb, 3),
    '--onac2':
      cr(ens(cand[1][0], sb, 3), '#0b0f1a') > cr(ens(cand[1][0], sb, 3), '#ffffff') ? '#0b0f1a' : '#ffffff',
    '--ok': '#3ddc97',
    '--bgg': `linear-gradient(135deg, ${mx(base, '#05070d', 0.8)} 0%, ${bg} 55%, ${bg} 72%, ${mx(base === D ? X : D, '#05070d', 0.84)} 100%)`,
  };
}
// Applique le thème de couleurs et la taille du texte à la page.
function theme() {
  try {
    const b = document.body;
    if (!b) return;
    b.style.zoom = [1, 1.15, 1.3][ST.zoom] > 1 ? [1, 1.15, 1.3][ST.zoom] : '';
    b.classList.toggle('rm', !!ST.rm);
    b.classList.toggle('nohp', !ST.hpb);
    const ks = [
        '--bg',
        '--card',
        '--bd',
        '--sb',
        '--tx',
        '--mu',
        '--ac',
        '--onac',
        '--hi',
        '--dm',
        '--ok',
        '--ac2',
        '--onac2',
        '--bgg',
      ],
      P =
        S && S.teams && !V.menu && !V.ed && !V.hv && !V.nth ? PAL[me().name] || ['#4b3fd9', '#ffb703'] : null;
    if (!P) {
      ks.forEach((k) => b.style.removeProperty(k));
      b.style.colorScheme = '';
      return;
    }
    const t = palette(P);
    for (const k in t) b.style.setProperty(k, t[k]);
    if (A.hc) {
      b.style.setProperty('--mu', '#d3d9e6');
      b.style.setProperty('--bd', mx(t['--card'], '#ffffff', 0.4));
    }
    b.style.colorScheme = 'dark';
  } catch (e) {}
}
// Planète d'origine de chaque équipe.
const PL = {
    'Snow Kids': 'Akillian',
    'Tigres Rouges': 'Akillian',
    Shadows: 'Ombra',
    'Team Paradisia': 'Paradisia',
    'Vortex': 'Kaldor',
    Lightnings: 'Xzion',
    Wambas: 'Wamba Prime',
    Rykers: 'Unadar',
    Xenons: 'Xenon Archipelago',
    Pirates: 'Pirates',
    Elektras: 'Hektonïa',
    Cyclopes: 'Cyclopia',
    Technodroids: 'Technoïd',
    'Comet': 'Vega',
    Quasars: 'Hélion',
    Echoes: 'Lyrrhia',
    Nocturnes: 'Ombra',
    Cumulus: 'Xzion',
    Magmas: 'Unadar',
    Titans: 'Kéthros',
    Mirage: 'Sahélis',
  },
  planet = (n) => PL[n] || n;
// COMPATIBILITÉ FLUIDE entre un joueur et une équipe (1 = parfaite).
// Particularités de Fluide selon l'origine : « multi » = Paradisia (le multifluide, composant de tous les
// fluides : compatible à 100 % avec tout), « none » = Pirates (aucun fluide, donc aucune compatibilité).
// Le Souffle d'Akillian s'éveille chez les Tigres Rouges à partir de la saison 2.
const trSouffle = () => ((typeof S == 'object' && S && S.season) || 1) >= 2,
  fxOf = (n) => (n == 'Tigres Rouges' && trSouffle() && FX['Snow Kids'] ? FX['Snow Kids'] : FX[n]);
function fluK(p) {
  try {
    const pl = planet(p.og || '');
    if (p.og == 'Tigres Rouges' && !trSouffle()) return 'none';
    return pl == 'Paradisia' ? 'multi' : pl == 'Pirates' ? 'none' : '';
  } catch (e) {
    return '';
  }
}
function compat(p, tn) {
  const og = p.og || tn;
  if (fluK(p) == 'multi') return 100;
  if (og == 'Tigres Rouges' && tn != 'Tigres Rouges' && !trSouffle()) return 0;
  if (og == 'Tigres Rouges' && trSouffle() && planet(tn) == 'Akillian') return 100;
  if (fluK(p) == 'none') return planet(og) == planet(tn) ? 100 : 0;
  if (og == tn || ((TN.some((x) => x[0] == tn) || NEWT.some((x) => x.n == tn)) && planet(og) == planet(tn))) return 100;
  if (p.cp && p.cp[tn] != null) return p.cp[tn];
  let h = 0;
  for (const c of p.n + tn) h = (h * 31 + c.charCodeAt(0)) % 997;
  const lv = (T.find((x) => x[0] == tn) || [0, 10])[1];
  return Math.max(
    5,
    Math.min(99, (planet(og) == planet(tn) ? 85 : 55) + (h % 16) - Math.max(0, lv - 10) * 3),
  );
}
// Arrivée d'un joueur dans une équipe (effet de la compatibilité sur le moral et le Fluide).
function join(p, t) {
  delete p.rv;
  p.og = p.og || T[(Math.random() * T.length) | 0][0];
  const c = compat(p, t.name),
    u = t === me();
  if (c >= 100 || fluK(p) == 'none') {
    p.nz = null;
    return;
  }
  if (Math.random() * 100 > c) {
    const x = c < 30 ? Math.round(26 * Math.pow((30 - c) / 25, 2) + (30 - c) / 5) : 0,
      n = c < 30 ? Math.ceil(x * 0.5) + 3 : Math.ceil((100 - c) / 20) + 1;
    p.nz = { l: n, t: n, s: c < 30 ? (100 - c) / 100 : (100 - c) / 200, x: x };
    if (x > 0) p.inj = Math.max(p.inj || 0, x);
    if (u)
      mail(
        x ? 'Severe rejection: ' + p.n : 'Nausea: ' + p.n,
        x
          ? p.n +
              ' violently rejects the Flux of ' +
              t.name +
              ' (compatibility ' +
              c +
              '%): he is unable to play for ' +
              x +
              ' matches' +
              (x >= 26 ? ' (a whole season)' : '') +
              ', then he will remain below par while he takes it on.'
          : p.n +
              ' rejects the Flux of ' +
              t.name +
              ' (compatibility ' +
              c +
              '%): mild discomfort for about ' +
              n +
              ' matches.',
      );
  } else {
    p.cp = p.cp || {};
    p.cp[t.name] = Math.max(c, 90);
    p.nz = null;
    if (u)
      mail(
        'Flux accepted: ' + p.n,
        p.n + ' adapts easily to the Flux of ' + t.name + ' (compatibility ' + c + ' %).',
      );
  }
}
// Section « Origine et Fluide » de la fiche d'un joueur.
function fluSec(p, t) {
  const og = p.og || (t ? t.name : '?');
  if (p.n == MKD.b && !mkHas(MKD.n)) return '<h2>Origin and Flux</h2><div>Origin and Flux not disclosed.</div>'; // contenu caché
  return (
    `<h2>Origin and Flux</h2><div>Planet: <b>${planet(og)}</b> · Flux of origin: <b>${fluK(p) == 'multi' ? 'Multiflux (compatible with every Flux)' : fluK(p) == 'none' ? (p.og == 'Tigres Rouges' ? 'None (the Breath of Akillian has not yet shown itself in the Tigres Rouges; made up for by their cybernetic boots)' : 'None (the Pirates have no Flux; made up for by more physique, stamina and determination)') : (FX[og] || {}).n || '—'}</b></div>${p.nz ? `<div style="color:#d33"><b>${p.nz.x ? '🛌 Severe rejection' : '🤢 Nausea'}</b>: rejection of the team's Flux${p.nz.x && p.inj ? ', unable to play for another ' + p.inj + ' match' + (p.inj > 1 ? 's' : '') : ''}, adapting in ~${Math.ceil(p.nz.l)} match${Math.ceil(p.nz.l) > 1 ? 's' : ''}</div>` : '<div class="mu">State: 🙂 comfortable with his team\'s Flux</div>'}<details class="dd" style="margin-top:4px"><summary class="mu">▸ Compatibility with each Flux (your team: ${t ? compat(p, t.name) + ' %' : '—'})</summary><div class="fc">` +
    T.map((x) => {
      const c = compat(p, x[0]);
      return `<div class="row" style="padding:2px 0;${t && x[0] == t.name ? 'font-weight:800' : ''}"><span class="nm">${x[2]} ${(fxOf(x[0]) || {}).n || x[0]}</span>${gg(c, { size: 44, fs: 34, c: '#b78bff', tt: 'Compatibility: ' + c + ' %' })}</div>`;
    }).join('') +
    '</div></details>'
  );
}
// Petit texte de compatibilité affiché sur les cartes.
const cmp = (p) => {
  const c = compat(p, me().name),
    k = fluK(p);
  if (k)
    return `<div class="mu" title="${k == 'multi' ? 'Multiflux: compatible with every Flux.' : 'The Pirates have no Flux: no rejection, but no Flux technique.'}" style="cursor:help;color:var(--ok)">🧬 ${k == 'multi' ? 'Multiflux' : 'No Flux'}</div>`;
  return `<div class="mu" title="Flux compatibility: the higher it is, the more easily the player adapts to your team's Flux. Below 60% he risks nausea, below 30% a severe rejection." style="cursor:help;color:${c < 30 ? '#d33' : c < 60 ? '#c80' : 'var(--ok)'}">🧬 ${c}%${c < 30 ? ' ⚠️' : ''}</div>`;
};
// Fiche détaillée d'un joueur (fenêtre).
// ======================================================================
// FICHE JOUEUR (inspirée d'une fiche de jeu de gestion, mêlée aux particularités de notre jeu :
// Fluide, origine, personnages de la série, cartes prismatiques, rôles, entraînement…).
// ======================================================================
const pfIc = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const pfCol = (v) => (v >= 16 ? '#2fb36b' : v >= 12 ? '#a6d637' : v >= 8 ? '#e0a526' : '#e5484d');
const pfRing = (v, c) => `<span class="pfr" style="--rc:${c || pfCol(v)}">${v}</span>`;
// Terrain : zones de jeu (heatmap) + repère de position moyenne du joueur.
function pfPitch(p) {
  const real = p.hm && (p.hmn || 0) > 0,
    x0 = [0.05, 0.24, 0.46, 0.68][Math.max(0, POS.indexOf(p.p))],
    g = real ? p.hm : hmCalc(p, x0, 0.5);
  let s = 0,
    cx = 0,
    cy = 0;
  g.forEach((v, i) => {
    s += v;
    cx += v * ((i % HMC) * 20 + 10);
    cy += v * (Math.floor(i / HMC) * 20 + 10);
  });
  s = s || 1;
  const col = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' }[p.p] || '#888',
    dot = `<circle cx="${(cx / s).toFixed(1)}" cy="${(cy / s).toFixed(1)}" r="6.5" fill="${col}" stroke="#fff" stroke-width="1.6"/><circle cx="${(cx / s).toFixed(1)}" cy="${(cy / s).toFixed(1)}" r="11" fill="none" stroke="${col}" stroke-width="1" opacity=".7"/>`;
  return hmSvg(p).replace('</svg>', dot + '</svg>');
}
// Courbe de progression : de la note actuelle vers le potentiel.
function pfTrend(p) {
  const prog = p.pt && p.age <= PTA && p.pt > p.o,
    a0 = p.age,
    a1 = prog ? Math.max(a0 + 3, 27) : Math.max(a0 + 3, 30),
    v0 = p.o,
    v1 = prog ? Math.max(p.pt, p.o) : p.o,
    lo = Math.floor(Math.min(v0, v1) - 3),
    hi = Math.ceil(Math.max(v0, v1) + 3),
    X = (a) => 38 + ((a - a0) / (a1 - a0)) * 190,
    Y = (v) => 14 + (1 - (v - lo) / (hi - lo)) * 78,
    pts = [];
  for (let a = a0; a <= a1; a += (a1 - a0) / 12) {
    const t = (a - a0) / (a1 - a0),
      e = prog ? 1 - Math.pow(1 - t, 1.8) : 0;
    pts.push(`${X(a).toFixed(1)},${Y(v0 + (v1 - v0) * e).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 240 112" class="pfg" role="img" aria-label="Development trend"><g stroke="#ffffff22"><line x1="38" y1="14" x2="228" y2="14"/><line x1="38" y1="53" x2="228" y2="53"/><line x1="38" y1="92" x2="228" y2="92"/></g><g fill="#9aa5c0" font-size="9" font-family="Montserrat,sans-serif"><text x="4" y="17">${hi}</text><text x="4" y="56">${Math.round((hi + lo) / 2)}</text><text x="4" y="95">${lo}</text><text x="38" y="108">${a0} yrs</text><text x="228" y="108" text-anchor="end">${Math.round(a1)} yrs</text></g><polyline points="${pts.join(' ')}" fill="none" stroke="var(--pc)" stroke-width="2.4" stroke-dasharray="${prog ? '' : '4 3'}"/><circle cx="${X(a0)}" cy="${Y(v0).toFixed(1)}" r="4" fill="#fff" stroke="var(--pc)" stroke-width="2"/>${prog ? `<circle cx="${X(a1)}" cy="${Y(v1).toFixed(1)}" r="4" fill="none" stroke="var(--pc)" stroke-width="2"/>` : ''}</svg>`;
}
function profBox() {
  const f = V.pf;
  if (!f) return '';
  const p = f.k == 'sq' ? me().sq[f.i] : f.k == 'mk' ? S.mkt[f.i] : f.k == 'nv' ? NAV[f.i] : f.k == 'lo' ? lop(f.i) : f.k == 'nm' ? plIndex().get(f.i) : f.k == 'ml' ? (V.mpp || [])[f.i] : f.k == 'lt' ? (() => { const [a, n] = String(f.i).slice(1).split('|'); return ((S.teams[+a] || {}).sq || []).find((x) => x.n == n); })() : V.ep[f.i];
  if (!p) return '';
  ensure(p);
  const at = attrs(p),
    sq = f.k == 'sq',
    tm = [...S.teams, ...(S.alt ? S.alt.teams : [])].find((t) => t.sq && t.sq.includes(p)),
    T0 = tm || me(),
    st = p.ss || {},
    pcol = { GK: '#e0a526', DEF: '#3b8fe8', MID: '#2fb36b', ATT: '#e5484d' }[p.p] || '#888',
    PN = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', ATT: 'Forward' }[p.p],
    og = p.og || T0.name,
    mkh = p.n == MKD.b && !mkHas(MKD.n), // contenu caché : origine non communiquée
    cp = compat(p, T0.name),
    rp = p.rp || [],
    avg = rp.length ? (rp.reduce((a, b) => a + b, 0) / rp.length).toFixed(1) : null;
  // Attributs groupés (9 attributs du jeu, dans l'ordre de AT).
  const ar = (i) => `<div class="pfar"><span>${p.p == 'GK' && i == 1 ? 'Reflexes' : AT[i]}</span>${pfRing(at[i])}</div>`,
    grp = (t, a) => `<div class="pfag"><div class="pkt"><b>${t}</b></div>${a.map(ar).join('')}</div>`;
  const moL = (p.mo ?? 60) >= 70 ? 'Excellent' : (p.mo ?? 60) >= 50 ? 'Good' : (p.mo ?? 60) >= 35 ? 'Medium' : 'Low',
    enL = (p.e ?? 100) >= 80 ? 'Fit' : (p.e ?? 100) >= 50 ? 'Fair' : (p.e ?? 100) >= 30 ? 'Tired' : 'Exhausted',
    cpL = fluK(p) == 'multi' ? 'Multiflux' : fluK(p) == 'none' ? 'No Flux' : cp >= 90 ? 'Perfect' : cp >= 60 ? 'Good' : cp >= 30 ? 'Risk of nausea' : 'Severe rejection',
    tile = (t, k, g, l, extra) => `<div class="pk pft2"><div class="pkt"><b>${t}</b>${hp(k)}</div>${g}<div class="pfl">${l}</div>${extra || ''}</div>`;
  const yc = st.yc || 0,
    rc = st.rc || 0,
    avail = p.inj ? `Injured: ${p.inj} day${p.inj > 1 ? 's' : ''}` : p.sus ? `Suspended: ${p.sus} match${p.sus > 1 ? 's' : ''}` : 'Available';
  const tiles =
    `<div class="pf4">` +
    tile('Morale', 'pfmo', gg(p.mo ?? 60, { size: 84 }), moL) +
    tile('Condition', 'pfco', gg(p.e ?? 100, { size: 84, c: '#2fd0c5' }), enL) +
    tile('Flux', 'pffl', gg(p.f, { size: 84, c: '#b78bff' }), 'Compat. ' + cp + ' % · ' + cpL) +
    tile(
      'Availability',
      'pfsu',
      `<div class="pfcd"><i class="cy" style="background:#ff8a3b"></i></div>`,
      avail,
      `<div class="pfl mu">${yc + rc + (st.ex || 0)} sin bin${yc + rc + (st.ex || 0) > 1 ? 's' : ''}</div>`,
    ) +
    `</div>`;
  const attrCard = `<div class="pk"><div class="pkt"><b>Attributes</b>${hp('pfa')}</div><div class="pfa3">${grp('Technique', [1, 2, 3, 5])}${grp('Physique', [0, 6, 8])}${grp('Mental', [4, 7])}</div></div>`;
  // Informations (texte).
  const info = [];
  if (p.c) info.push(`${p.n} is a character from the series.`);
  if (p.pr) info.push('Prismatic card: an exceptional player.');
  info.push(mkh ? 'Origin and Flux not disclosed.' : `From ${planet(og)} · Flux of origin: ${(FX[og] || {}).n || '—'}.`);
  info.push(
    cp >= 60
      ? `He fits well with the Flux of ${T0.name} (${cp} %).`
      : cp >= 30
        ? `Compatibility of ${cp}% with the Flux of ${T0.name}: risk of nausea.`
        : `Compatibility of ${cp}% with the Flux of ${T0.name}: severe rejection likely.`,
  );
  if (p.nz) info.push(p.nz.x ? 'He is currently suffering a severe Flux rejection.' : 'He suffers from Flux-related nausea.');
  info.push(`${p.age} yrs · ${p.ct} year${p.ct > 1 ? 's' : ''} of contract left, wages ${money(sal(p))} per match.`);
  if (p.pt && p.age <= PTA) info.push(`Estimated potential: ${p.pt}.`);
  if (isCap(p, T0)) info.push('He wears the captain\'s armband.');
  if (p.ln) info.push(`On loan (${p.ln.left} match${p.ln.left > 1 ? 's' : ''} left${p.ln.left > 1 ? 's' : ''}).`);
  const infoCard = `<div class="pk"><div class="pkt"><b>Information</b>${hp('pfi')}</div><ul class="pfin">${info.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
  // Statut et contrat.
  const li = sq ? me().lu.indexOf(f.i) : -1,
    stat = p.ln ? 'On loan' : p.rv ? 'In the reserves' : li >= 0 ? 'Starter · ' + slots(me().form)[li] : sq ? 'Substitute' : tm ? tm.name : 'Available';
  const contrat =
    `<div class="pk"><div class="pkt"><b>Status and contract</b></div><div class="pf2c"><div><span class="mu">Status</span><b>${stat}</b></div><div><span class="mu">Contract</span><b>${p.ct} year${p.ct > 1 ? 's' : ''}</b></div><div><span class="mu">Wages</span><b>${sal(p)} / match</b></div><div><span class="mu">Value</span><b>${money(price(p))}</b></div></div>` +
        (sq
      ? `<div class="ctl" style="margin-top:8px">${[1, 2, 3].map((y) => `<button ${p.rn || p.ct + y > 5 || S.cash < sal(p) * y * 8 ? 'disabled' : ''} onclick="renew(${f.i},${y})">+${y} year${y > 1 ? 's' : ''} (${sal(p) * y * 8})</button>`).join('')}</div><div class="mu" style="font-size:12px">${p.rn ? 'Negotiation already attempted this season.' : 'One attempt per season; agreement not guaranteed, the cost is only paid if agreed.'}</div>`
      : '') +
    `</div>`;
  const dev =
    p.pt && p.age <= PTA && p.pt <= p.o ? 'At his peak' : p.age <= 21 ? 'Young talent' : p.age <= PTA ? 'Developing' : p.age <= 30 ? 'At his peak' : 'Declining',
    trend = `<div class="pk"><div class="pkt"><b>Development trend</b>${hp('pfd')}</div><div class="pfgw">${pfTrend(p)}<div class="pf2c"><div><span class="mu">Development</span><b>${dev}</b></div><div><span class="mu">Current rating</span><b>${p.o}</b></div><div><span class="mu">Potential</span><b>${p.pt && p.age <= 26 ? (p.pt > p.o ? p.o + ' – ' + p.pt : p.o + ' (reached)') : '—'}</b></div></div></div></div>`;
  const mg = (h) => (sq && h ? `<div class="pk pfm3">${h}</div>` : ''),
    mgR = sq ? mg(roleSec(p, f.i)) : '',
    mgC = sq ? mg(capSec(p, f)) : '';
  const fl = `<details class="pk dd" open><summary><b>Origin and Flux: compatibility with each team</b></summary>${fluSec(p, f.k == 'ed' ? null : me())}</details>`;
  // Colonne de gauche.
  const r1 = rolePick(p, 're'),
    r2 = rolePick(p, 'rs'),
    rn = (r, ph) => (r && ROLES[r.g] ? ROLES[r.g][ph][r.i][0] : 'Standard'),
    row = (a, b) => `<div class="pfi"><span>${a}</span><b>${b}</b></div>`;
  const left =
    `<div class="pk"><div class="pfi0">${row('Age', p.age + ' yrs')}${row('Foot', FTN[foot(p)])}${row('Planet', mkh ? 'Not disclosed' : planet(og))}${row('Flux of origin', mkh ? 'Not disclosed' : (FX[og] || {}).n || '—')}${row('Matches played', p.mp || 0)}${row('Value', price(p))}</div></div>` +
    `<div class="pk"><div class="pkt"><b>Position and playing zones</b>${hp('heat')}</div>${pfPitch(p)}<div class="pfi0" style="margin-top:8px">${row('Position', PN)}${row('Role with the ball', rn(r1, 'ep'))}${row('Role without the ball', rn(r2, 'sp'))}</div></div>` +
    (sq ? `<div class="pk"><div class="pkt"><b>Actions</b></div>${loanSec(p, f.i)}${rvSec(p, f.i)}</div>` : '');
  // Colonne de droite.
  const tt = ptSec(p),
    ic = (n, l, v) => `<div class="pfs">${pfIc(n)}<span>${l}</span><b>${v}</b></div>`,
    stats =
      `<div class="pk"><div class="pkt"><b>Recent form</b>${hp('pfp')}</div><div class="pfrp">${[0, 1, 2, 3, 4].map((i) => `<span class="${rp[i] != null ? 'ok' : ''}">${rp[i] != null ? rp[i].toFixed(1) : '–'}</span>`).join('')}</div><div class="pfl">Average rating: <b>${avg ?? '–'}</b></div></div>` +
      `<div class="pk"><div class="pkt"><b>Season statistics</b>${hp('pfs')}</div>${ic('team', 'Appearances', p.mp || 0)}${ic('ball', 'Goals', p.g || 0)}${ic('swap', 'Assists', st.a || 0)}${ic('target', 'Shots on target', (st.ot || 0) + ' / ' + (st.sh || 0))}${p.p == 'GK' ? ic('glove', 'Saves', st.sv || 0) : ''}${p.p == 'GK' || p.p == 'DEF' ? ic('shield', 'Clean sheets', st.cs || 0) : ''}${ic('medal', 'Player of the match', st.mm || 0)}<div class="pfs"><i class="pfcc cy" style="background:#ff8a3b"></i><span>Sin bins</span><b>${yc + rc + (st.ex || 0)}</b></div></div>` +
      (tt ? `<div class="pk">${tt.replace(/^<h2>Titles<\/h2>/, '<div class="pkt"><b>Titles</b></div>')}</div>` : '');
  const shirt = `<div class="pk pfsh">${jersey(kitOf(T0), pnum(T0, p), p.n, 110)}<div class="pfl">Shirt number: <b>${pnum(T0, p)}</b></div></div>`;
  return `<div class="pfm" onclick="V.pf=null;render()"><div class="pfc${p.pr ? ' prs' : p.c ? ' chr' : ''}" data-fo="pl:${String(p.n).replace(/"/g, '&quot;')}" style="--pc:${pcol}" onclick="event.stopPropagation()"><div class="pfh">${photo(p)}<div style="flex:1 1 auto;min-width:0"><div class="pfn">${p.c ? '★ ' : ''}<span class="${p.pr ? 'prn' : p.c ? 'chn' : ''}">${p.n}</span>${fp(p)}${p.nz ? ' ' + pfIc('sick') : ''}</div><div class="pfch"><span class="chp" style="background:var(--pc);color:#071016">${PN}</span>${tm ? `<span class="chp">${tm.name}</span>` : mkh ? '<span class="chp">Club not disclosed</span>' : ''}<span class="chp" title="${FTN[foot(p)]}">${footIc(p)}${FTN[foot(p)]}</span><span class="chp">${p.age} yrs</span><span class="chp">${mkh ? 'Planet not disclosed' : planet(og)}</span>${p.inj ? `<span class="chp" style="background:#d33;color:#fff">${pfIc('warn')}unavailable ${p.inj} day${p.inj > 1 ? 's' : ''}</span>` : ''}${p.ln ? `<span class="chp">${pfIc('loan')}loan</span>` : ''}</div></div>${tm ? `<div class="pft" title="${tm.name}">${tm.em}</div>` : ''}<div class="pfv"><span>${pfIc('coin')}${money(price(p))}</span><span class="mu">${sal(p)} / match · ${p.ct} year${p.ct > 1 ? 's' : ''}</span></div><div class="pfrg"><div><span>Overall</span><div class="pfo">${p.o}</div>${xpB(p, 'h')}</div><div><span>Potential</span><div class="pfo pt">${p.pt && p.age <= 26 ? p.pt : '—'}</div></div></div><button class="pfx" onclick="V.pf=null;V.pn='';render()" aria-label="Close">✕</button></div><div class="pfsc"><div class="pf2"><div class="pc1">${left}${mgC}</div><div class="pc2">${tiles}${attrCard}<div class="pf2r"><div class="pc2s">${infoCard}${trend}</div><div class="pc2s">${contrat}${fl}</div></div></div><div class="pc3">${stats}${shirt}${mgR}</div></div>${V.pn ? `<div style="margin:8px 18px 0"><b>${V.pn}</b></div>` : ''}</div></div></div>`;
}
// Ajuste les barres de progression.
function barFix() {
  try {
    document.querySelectorAll('.bar').forEach((b) => {
      const i = b.firstElementChild;
      if (!i) return;
      const w = Math.round(parseFloat(i.style.width) || 0),
        pl = !!b.closest('.pc,.row');
      const lo = pl && w < 30;
      b.classList.toggle('lo', lo);
      b.title = (pl ? 'Energy: ' : 'Rating: ') + w + ' %' + (lo ? ' (low: risk of fatigue)' : '');
      b.setAttribute('role', 'img');
      b.setAttribute('aria-label', b.title);
    });
  } catch (e) {}
}
// Gère les sections repliables.
function fold() {
  try {
    const c = document.querySelector('.ct');
    if (!c) return;
    V.dt = V.dt || {};
    [...c.children].forEach((h) => {
      if (h.tagName != 'H2') return;
      let n = h.nextElementSibling;
      const arr = [];
      while (n && arr.length < 4) {
        arr.push(n);
        if (n.classList.contains('card')) break;
        n = n.nextElementSibling;
      }
      if (!n || !n.classList.contains('card')) return;
      const t0 = ((h.firstChild && h.firstChild.textContent) || '').replace(/\(.*?\)/g, '').trim(),
        k = V.tab + ':' + t0,
        d = document.createElement('details'),
        s = document.createElement('summary');
      d.className = 'dt card';
      d.open = true; // sections toujours dépliées : plus de repli
      s.addEventListener('click', (ev) => ev.preventDefault());
      d.addEventListener('toggle', () => {
        if (!d.open) d.open = true;
      });
      s.innerHTML = h.innerHTML;
      d.appendChild(s);
      c.insertBefore(d, h);
      arr.forEach((x) => {
        if (x.classList.contains('card')) x.classList.add('in');
        d.appendChild(x);
      });
      h.remove();
      d.addEventListener('toggle', () => {
        V.dt[k] = d.open;
      });
    });
    // Classements : titre + onglets + résultats dans un seul encadré.
    [...c.children].forEach((x) => {
      const t = x.classList.contains('ctl') && x.firstElementChild;
      const nx = x.nextElementSibling;
      if (!t || t.tagName != 'B' || !/^Rankings/.test(t.textContent) || !nx || !nx.classList.contains('card')) return;
      const d = document.createElement('details'),
        sm = document.createElement('summary');
      d.className = 'dt card';
      d.open = true;
      sm.appendChild(t);
      if (x.firstElementChild && x.firstElementChild.classList.contains('hp')) sm.appendChild(x.firstElementChild);
      sm.addEventListener('click', (ev) => ev.preventDefault());
      d.appendChild(sm);
      c.insertBefore(d, x);
      x.style.margin = '0 0 8px';
      d.appendChild(x);
      nx.classList.add('in');
      d.appendChild(nx);
    });
    // Transferts : trois colonnes aux emplacements FIXES (plus de trous ni de sauts).
    if (V.tab == 'mkt' && c.children.length > 3) {
      const kids = [...c.children],
        col = (n) => {
          const e = document.createElement('div');
          e.className = 'tcol mk' + n;
          return e;
        },
        A = col('a'),
        B = col('b'),
        C = col('c');
      const sec = kids.filter((e) => e.tagName == 'DETAILS' || e.classList.contains('card'));
      sec.forEach((e, i) => {
        const t = (e.querySelector('summary') || e).textContent || '';
        (/Market/.test(t) ? C : i <= 2 ? A : B).appendChild(e);
      });
      const w = document.createElement('div');
      w.className = 'tcols mkc';
      [A, B, C].forEach((e) => e.children.length && w.appendChild(e));
      c.appendChild(w);
    }
  } catch (e) {}
}
// Transforme un texte en identifiant simple (minuscules, sans accents).
const slug = (s) =>
    String(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ''),
  F = (m) => (m.f && !/Galactik Post/.test(m.f.n) ? m.f : (m.f = snd(m.t, m.b)));
// Associe un courrier à un expéditeur (nom, adresse, couleur) selon son contenu.
// Photo de Callie Mystic (Arcadia News) pour l'avatar des mails de presse.
const CALAV = '<img class="avp" src="img/callie_mystic.jpg" alt="Callie Mystic">';
function snd(t, b) {
  const c = slug(me().name),
    L = 'galactikleague.gal',
    P = (n, e, i, k) => ({ n, e, i, k });
  let m;
  if (/Derby|Classico/.test(t)) return P('Galactic League · Security', 'securite@' + L, '🔥', '#d33');
  if (t[0] == '\u200b') return P('Mr Nether', 'monsieur.nether@ombre-mail.gal', '❓', '#555');
  if (/Suspicious offer/.test(t)) return P('Unknown sender', 'anonyme@ombre-mail.gal', '❓', '#555');
  if (/Scandal|Fine/.test(t)) return P('Disciplinary committee', 'discipline@' + L, '⚖️', '#7a4dd8');
  if (/^Galactik Cup: the group draw/.test(t)) return P('Callie Mystic · Arcadia News', 'calliemystic@arcadianews.gal', CALAV, '#e8743b');
  if (/^Galactik Cup: invitation/.test(t)) return P('Galactik Cup committee', 'comite@galactikcup.gal', '🏆', '#e0a526');
  if (/^Interview/.test(t))
    return P('Callie Mystic · Arcadia News', 'calliemystic@arcadianews.gal', CALAV, '#e8743b');
  if (/^Press|^News|^Arcadia News/.test(t)) return P('Callie Mystic · Arcadia News', 'calliemystic@arcadianews.gal', CALAV, '#e8743b');
  if (/^Event/.test(t)) return P('Galactic League', 'ligue@' + L, '📣', '#3b8fe8');
  if (/Injury|Automatic substitutions|Severe rejection|Nausea|Flux accepted|Flux mastered/.test(t))
    return P('Medical department', 'medical@' + c + '.gal', '🩺', '#2fb36b');
  if ((m = t.match(/^Offer from (.+) for/)))
    return P('Management of ' + m[1], 'direction@' + slug(m[1]) + '.gal', '🏢', '#3b8fe8');
  if (/Offer rebuffed/.test(t)) return P('Player\'s agent', 'agent@agence-stellaire.gal', '💼', '#c9a227');
  if (/^Transfer:|Transfer market/.test(t))
    return P('Galactik Transfers', 'mercato@galactiktransferts.gal', '🔄', '#3b8fe8');
  if (/^Sponsor signed/.test(t)) {
    const n = b.split(' : ')[0];
    return P(n, 'partenariats@' + slug(n) + '.gal', '🤝', '#c9a227');
  }
  if (/ponsor/.test(t)) return P('Partnerships department', 'partenariats@' + c + '.gal', '🤝', '#c9a227');
  if (/Contracts/.test(t))
    return P('Legal department', 'juridique@' + c + '.gal', '⚖️', '#7a4dd8');
  if (/Purchase option|oan/.test(t)) return P('Loans department', 'prets@' + L, '🔁', '#3b8fe8');
  if (/Transfer completed/.test(t))
    return P('Transfers department', 'transferts@' + c + '.gal', '🔄', '#3b8fe8');
  if (/Progress|Academy/.test(t))
    return P('Academy', 'formation@' + c + '.gal', '🎓', '#2fb36b');
  if ((m = t.match(/^(.+) is unhappy/)))
    return P('Agent of ' + m[1], 'agent.' + slug(m[1]) + '@agence-stellaire.gal', '💼', '#c9a227');
  if (/Stadium/.test(t)) return P('Facilities department', 'installations@' + c + '.gal', '🏟️', '#2fb36b');
  if (/Achievement/.test(t)) return P('Galactic League', 'ligue@' + L, '🏆', '#e0a526');
  if (/Welcome|review|board|Board|Financial alert/.test(t))
    return P('Board of directors', 'conseil@' + c + '.gal', '🏛️', '#7a4dd8');
  return P('Galactic League', 'ligue@' + L, '📣', '#3b8fe8');
}
// Signature d'un expéditeur de courrier.
function mSig(s) {
  const n = s.n,
    c = me().name;
  let r,
    tm = null;
  if (/^Unknown|^Mr Nether|^Unknown sender/.test(n)) return '';
  if (/^Board of/.test(n)) r = ['Odile Marchand', 'Chair of the board of directors · ' + c];
  else if (/^Medical department/.test(n)) r = ['Dr Haru Okamoto', 'Club doctor · ' + c];
  else if (/^Academy/.test(n)) r = ['Tiana Roux', 'Academy director · ' + c];
  else if (/Arcadia News/.test(n)) r = ['Callie Mystic', 'Arcadia News'];
  else if (/Security/.test(n)) r = ['Security directorate', 'Galactic League'];
  else if (/^Disciplinary committee/.test(n))
    r = ['The chairman of the committee', 'Galactic League · Discipline'];
  else if (/^Loans department/.test(n)) r = ['Loans department', 'Galactic League'];
  else if (/^Galactic League/.test(n)) r = ['The secretariat', 'Galactic League'];
  else if (/^Management of /.test(n))
    ((r = ['Sporting management', '']), (tm = (S.teams || []).find((x) => x.name == n.slice(13))));
  else if (/^Agent/.test(n)) r = ['Stellar Agency', 'Player representation'];
  else if (/^Galactik Transfers/.test(n)) r = ['Transfer unit', 'Galactik Transfers'];
  else if (/^Partnerships department/.test(n)) r = ['Partnerships department', c];
  else if (/^Legal department/.test(n)) r = ['Legal department', c];
  else if (/^Transfers department/.test(n)) r = ['Transfers department', c];
  else if (/^Facilities department/.test(n)) r = ['Facilities department', c];
  else if (n == 'Brenn Castellan') r = ['Brenn Castellan', 'Assistant coach · video analysis · ' + c];
  else r = ['The partnerships team', n];
  if (!tm && (r[1] == c || r[1].endsWith(' · ' + c))) tm = me();
  const ro = tm ? r[1].replace(' · ' + c, '').replace(c, '') : r[1];
  return `<div class="msig">${r[0]}${ro ? `<br><span class="mu">${ro}</span>` : ''}${tm ? `<div class="mst"><span class="mse">${tm.em}</span><span>${tm.name}</span></div>` : ''}</div>`;
}
// Page « Boîte de réception ».
// Tous les joueurs connus du jeu (équipes, marché, académie), indexés par leur nom.
function plIndex() {
  const m = new Map(),
    add = (p) => p && p.n && p.n.length >= 4 && !m.has(p.n) && m.set(p.n, p);
  try {
    S.teams.forEach((t) => (t.sq || []).forEach(add));
    (S.mkt || []).forEach(add);
    ((S.ac && S.ac.y) || []).forEach(add);
  } catch (e) {}
  return m;
}
// Dans le texte d'un mail : met en gras les noms de joueurs et retourne ces joueurs (pour afficher leurs cartes).
// pl : joueurs dont parle précisément le mail (rumeurs…) : leur nom est surligné et leur carte affichée en premier.
function mailNames(b, pl) {
  const ix = plIndex(),
    hl = new Set();
  (pl || []).forEach((q) => {
    if (!q || !q.n) return;
    hl.add(q.n);
    if (!ix.has(q.n)) ix.set(q.n, q);
  });
  const names = [...ix.keys()].sort((a, c) => c.length - a.length),
    found = (pl || []).map((q) => q && ix.get(q.n)).filter(Boolean);
  if (!names.length || !b) return { h: b, L: found };
  const re = new RegExp(
    '(?<![\\p{L}])(' + names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])',
    'gu',
  );
  const h = String(b)
    .split(/(<[^>]*>)/)
    .map((x) =>
      x[0] == '<'
        ? x
        : x.replace(re, (n) => {
            const p = ix.get(n);
            if (p && !found.includes(p)) found.push(p);
            return hl.has(n) ? `<mark class="mhl">${n}</mark>` : `<b>${n}</b>`;
          }),
    )
    .join('');
  const L = found.slice(0, 6);
  V.mpl = L.map((p) => p.n);
  V.mpp = L;
  return { h, L };
}
// Ouvre la fiche d'un joueur cité dans un mail (V.mpl = noms affichés).
function prn(k) {
  const n = (V.mpl || [])[k],
    t = me(),
    i = t.sq.findIndex((p) => p.n == n);
  if (i >= 0) return prof('sq', i);
  if (!plIndex().has(n)) return; // joueur cité hors de la base (fiche non consultable)
  V.pf = { k: 'nm', i: n };
  V.pn = '';
  render();
}
// Sépare le texte d'un mail de ses « résultats » (réponses et décisions ajoutées à la fin).
function mailSplit(b) {
  const P = String(b).split(/\n\n(?=→|↩️ Your reply)/);
  return { main: P[0], res: P.slice(1) };
}
// Encadré bien visible : choix du joueur et résultat obtenu (vert = favorable, rouge = défavorable).
function mailRes(t) {
  const bad = /declin|refus|not possible|insufficient|returns|didn't reply|withdraws its offer|unavailable|full/i.test(t) || (/[−-]\d/.test(t) && !/\+\d/.test(t));
  let ch = '',
    rs = t.replace(/^→ ?/, '');
  const m = /^↩️ Your reply: ([^\n]*)\n([\s\S]*)$/.exec(t);
  if (m) {
    ch = m[1];
    rs = m[2];
  }
  return `<div class="mres ${bad ? 'bad' : 'ok'}"><div class="mresh"><span class="mresi">${bad ? '✖' : '✔'}</span><b>Result of your decision</b></div>${ch ? `<div class="mresc"><small>Your choice</small><span>${ch}</span></div>` : ''}<div class="mresr">${rs}</div></div>`;
}
function mailView() {
  const f = V.mf || 'in',
    q = (V.mq || '').toLowerCase(),
    all = S.mail.map((m, i) => [m, i]),
    fl = {
      in: (m) => !m.x,
      unr: (m) => m.u && !m.x,
      star: (m) => m.s && !m.x,
      act: (m) => m.a && !m.x,
      trash: (m) => m.x,
    },
    cnt = (k) => all.filter(([m]) => fl[k](m)).length,
    L = all.filter(
      ([m]) => fl[f](m) && (!q || (m.t + ' ' + F(m).n + ' ' + F(m).e + ' ' + m.b).toLowerCase().includes(q)),
    ),
    sh = L,
    ids = new Set(L.map(([, i]) => i)),
    sel = (V.ms || []).filter((i) => ids.has(i)),
    shIds = sh.map(([, i]) => i),
    RQ = mailReq(),
    unrN = all.filter(([m]) => m.u && !m.x).length,
    allOn = shIds.length && shIds.every((i) => sel.includes(i));
  const side = `<select class="mfs" title="Dossier" onchange="V.mf=this.value;V.mp=0;V.ms=[];V.mo=-1;render()">${[
    ['in', 'Inbox'],
    ['unr', 'Unread'],
    ['star', 'Followed'],
    ['act', 'To handle'],
    ['trash', 'Bin'],
  ]
    .map(([k, n]) => `<option value="${k}" ${f == k ? 'selected' : ''}>${n}${cnt(k) ? ' (' + cnt(k) + ')' : ''}</option>`)
    .join('')}</select>`;
  const rows =
    sh
      .map(([m, i]) => {
        const s = F(m);
        return `<div data-fk="ml:${i}" class="mr ${m.u ? 'u' : ''} ${V.mo === i ? 'sel' : ''} ${sel.includes(i) ? 'chk' : ''}" onclick="mOpen(${i})"><span class="mdot ${m.u ? 'u' : ''}" title="${m.u ? 'Unread' : 'Read'}"></span><span class="mck ${sel.includes(i) ? 'on' : ''}" onclick="event.stopPropagation();mTog(${i})">${sel.includes(i) ? '✓' : ''}</span><span class="av" style="background:${s.k}">${s.i}</span><div class="mt"><div class="ms"><b>${s.n}</b><span class="mu">${fmtDay(m.dt || 0)}</span></div><div class="mj">${m.u ? '<b>' + m.t + '</b>' : m.t}${m.a ? ' ⚡' : ''}${RQ.includes(i) ? ' <span class="mreq">Reply required</span>' : ''}${/\n\n(→|↩️ Your reply)/.test(m.b) ? ' <span class="mrd">✓ Replied</span>' : ''}</div><div class="mu mp">${mailSplit(m.b).main.replace(/\n/g, ' ').slice(0, 70)}</div></div><span class="stz" onclick="event.stopPropagation();mStar(${i})">${m.s ? '⭐' : '☆'}</span></div>`;
      })
      .join('') || '<div class="mu" style="padding:16px">No messages.</div>';
  const m = S.mail[V.mo],
    s = m && F(m),
    MB = m ? mailSplit(m.b) : { main: '', res: [] },
    MN = m ? mailNames(MB.main, m.pl) : { h: '', L: [] },
    pane = m
      ? `<div class="ctl" style="justify-content:space-between"><button class="mb" onclick="V.mo=-1;render()">← Back</button><span><button onclick="mUnread(${V.mo})">✉️ Unread</button> <button data-fk="mstar" data-ic="${m.s ? 1 : 0}" onclick="mStar(${V.mo})">${m.s ? '⭐' : '☆'}</button> ${m.x ? `<button onclick="mRestore(${V.mo})">↩ Restore</button> <button onclick="mPurge(${V.mo})">❌ Delete permanently</button>` : `<button onclick="mDel(${V.mo})">🗑</button>`}</span></div><h3 style="margin:10px 0 6px;font-size:18px">${m.t}</h3><div class="ctl" style="gap:10px;flex-wrap:nowrap"><span class="av" style="background:${s.k}">${s.i}</span><div><b>${s.n}</b> <span class="mu">&lt;${s.e}&gt;</span><div class="mu">to ${me().name} · ${fmtDay(m.dt || 0)} · MD${m.d}</div></div></div><div style="white-space:pre-line;margin:12px 0 8px;line-height:1.5">${MN.h}</div>${m.np != null ? `<button class="p" style="margin-bottom:8px" onclick="npOpen(${m.np})">Read the paper</button>` : ''}${m.cr && typeof crBox == 'function' ? crBox(m.cr) : ''}${MB.res.map(mailRes).join('')}${MN.L.length ? `<div class="mpl"><div class="mu" style="margin-bottom:4px">${MN.L.length > 1 ? 'Players mentioned' : 'Player mentioned'}</div><div class="pg${V.vw == 'l' ? ' l' : ''}">${MN.L.map((p, k) => pc(p, '', 'prn(' + k + ')').replace(/prof\('(?:ed|sq|mk|lo)',[^)]*\)/g, 'prn(' + k + ')')).join('')}</div></div>` : ''}${mSig(s)}${m.a ? `<div class="ctl">${m.a.map((a, j) => `<button class="p" onclick="act(${V.mo},${j})">${a[0]}</button>`).join('')}</div>` : ''}${
          reps(m).length
            ? `<div class="mu" style="margin-top:10px">↩️ Reply:</div><div class="ctl">${reps(m)
                .map(([l, k]) => `<button onclick="reply(${V.mo},'${k}')">${l}</button>`)
                .join('')}</div>`
            : ''
        }`
      : '<div class="mu" style="padding:30px;text-align:center">📬 Select a message to read it.</div>';
  return `<div class="card wide mbox ${m ? 'open' : ''}">${RQ.length ? `<div class="mgate">✉️ <b>Reply required</b>: reply ${RQ.length > 1 ? 'to the ' + RQ.length + ' mails marked' : 'to the mail marked'} “Reply required” to be able to continue the game.</div>` : ''}<div class="mtop"><b>📥 Inbox ${hp('mbox')}</b>${side}<input placeholder="Search messages" value="${V.mq || ''}" onchange="V.mq=this.value;V.mp=0;V.ms=[];render()"><span class="mck ${allOn ? 'on' : ''}" title="Select all" onclick="mTogAll([${shIds}])">${allOn ? '✓' : ''}</span>${sel.length ? `<span class="mu"><b>${sel.length}</b> selected${sel.length > 1 ? 's' : ''}</span>${f == 'trash' ? `<button onclick="mSelRestore()">Restore (${sel.length})</button><button onclick="mSelPurge()">Delete permanently (${sel.length})</button>` : `<button class="p" onclick="mSelDel()">Delete (${sel.length})</button>`}<button onclick="V.ms=[];render()">Cancel</button>` : ''}<span class="mu">${L.length} message${L.length > 1 ? 's' : ''}${unrN ? ' · <b class="mnb">' + unrN + ' unread' + (unrN > 1 ? 's' : '') + '</b>' : ''}</span><button onclick="mReadAll()">Mark all as read</button>${f == 'trash' ? '<button onclick="mEmpty()">Empty the bin</button>' : ''}</div><div class="mgrid"><div class="mlist">${rows}</div><div class="mpane"${m ? ` data-fo="ml:${V.mo}"` : ''}>${pane}</div></div></div>`;
}
// Ouvre un message.
function mOpen(i) {
  const m = S.mail[i];
  if (!m) return;
  m.u = 0;
  V.mo = i;
  render();
}
// Marque un message avec une étoile.
function mStar(i) {
  S.mail[i].s = !S.mail[i].s;
  save();
  render();
}
// Marque un message comme non lu.
function mUnread(i) {
  S.mail[i].u = 1;
  V.mo = -1;
  save();
  render();
}
// Coche une case de message.
function mTog(i) {
  const a = V.ms || [];
  V.ms = a.includes(i) ? a.filter((x) => x !== i) : a.concat(i);
  render();
}
// Coche tous les messages.
function mTogAll(ids) {
  const a = V.ms || [],
    all = ids.length && ids.every((i) => a.includes(i));
  V.ms = all ? a.filter((i) => !ids.includes(i)) : [...new Set(a.concat(ids))];
  render();
}
// Liste des messages cochés.
function mSel() {
  return (V.ms || []).filter((i) => S.mail[i]);
}
// Met les messages cochés à la corbeille.
function mSelDel() {
  const rq = mailReq();
  mSel().forEach((i) => {
    if (!rq.includes(i)) S.mail[i].x = 1;
  });
  V.ms = [];
  V.mo = -1;
  save();
  render();
}
// Restaure les messages cochés.
function mSelRestore() {
  mSel().forEach((i) => delete S.mail[i].x);
  V.ms = [];
  V.mo = -1;
  save();
  render();
}
// Supprime définitivement les messages cochés.
function mSelPurge() {
  const k = new Set(mSel().map((i) => S.mail[i]));
  S.mail = S.mail.filter((m) => !k.has(m));
  V.ms = [];
  V.mo = -1;
  save();
  render();
}
// Met un message à la corbeille.
function mDel(i) {
  if (mailReq().includes(i)) return;
  S.mail[i].x = 1;
  V.ms = [];
  V.mo = -1;
  save();
  render();
}
// Restaure un message.
function mRestore(i) {
  delete S.mail[i].x;
  V.mo = -1;
  save();
  render();
}
// Supprime définitivement un message.
function mPurge(i) {
  S.mail.splice(i, 1);
  V.ms = [];
  V.mo = -1;
  save();
  render();
}
// Vide la corbeille.
function mEmpty() {
  S.mail = S.mail.filter((m) => !m.x);
  V.ms = [];
  V.mo = -1;
  save();
  render();
}
// Ajoute un jeune joueur à l'équipe.
function youth1() {
  const t = me(),
    U = new Set(S.teams.flatMap((x) => x.sq.map((p) => p.n)));
  t.sq.push({
    ...nomNG(planet(t.name), U),
    p: POS[(1 + Math.random() * 3) | 0],
    o: 45 + stL('y') * 4 + ((Math.random() * 8) | 0),
    e: 100,
    f: (40 + Math.random() * 50) | 0,
    g: 0,
    og: t.name,
  });
}
// Réponses proposées pour un message.
function reps(m) {
  const n = F(m).n,
    t = m.t;
  if (m.r || m.a || m.x) return [];
  if (n.startsWith('Board'))
    return [
      ['Promise results', 'c1'],
      ['Ask for extra funds (+600)', 'c2'],
      ['Ask for time', 'c3'],
    ];
  if (n == 'Medical department') {
    if (/^Injury: /.test(t))
      return [
        ['Speed up rehab (−2 matches, 200 cr.)', 'm1'],
        ['Let it be', 'm0'],
      ];
    if (/^(Nausea|Severe rejection): /.test(t))
      return [
        ['Closer monitoring (adaptation −1 match, 150 cr.)', 'm2'],
        ['Let it be', 'm0'],
      ];
  }
  if (/^(Galactik Post|Callie Mystic · Arcadia News)$/.test(n) && /^Press/.test(t)) {
    if (PZ.some((x) => x.t == t)) return [];
    if (/^Press: masterclass/.test(t))
      return [
        ['Stay humble', 'p1'],
        ['Dedicate the win to the supporters', 'p3'],
        ['Show your ambitions', 'p4'],
      ];
    if (/^Press: rout/.test(t))
      return [
        ['Own the defeat', 'p5'],
        ['Protect the players', 'p6'],
        ['Hit back', 'p2'],
      ];
    if (/^Press: promise kept/.test(t))
      return [
        ['Stay humble', 'p1'],
        ['Promise victory again', 'p7'],
      ];
    if (/^Press: promise broken/.test(t))
      return [
        ['Own your mistake', 'p5'],
        ['Promise to make up for it', 'p8'],
        ['Hit back', 'p2'],
      ];
    return [
      ['Stay diplomatic', 'p1'],
      ['Hit back', 'p2'],
    ];
  }
  if (n == 'Academy' && /^Academy/.test(t))
    return [
      ['Ask for one more signing (300 cr.)', 'f1'],
      ['Thank them', 'm0'],
    ];
  return [];
}
// Envoie la réponse choisie à un message.
function reply(i, k) {
  const m = S.mail[i];
  if (!m || m.r) return;
  const t = m.t,
    p = me().sq.find((x) => t.includes(x.n)),
    lab = (reps(m).find((x) => x[1] == k) || [''])[0];
  let a = 'Message received.';
  if (k == 'c1') {
    S.conf = Math.min(100, S.conf + 3);
    a = 'The board notes your commitments and expects results.';
  } else if (k == 'c2') {
    if (S.conf >= 50) {
      tx('Exceptional allowance', 600);
      a = 'The board grants extra funds of 600 k.';
    } else {
      S.conf = Math.max(0, S.conf - 2);
      a = 'The board refuses: confidence isn\'t high enough.';
    }
  } else if (k == 'c3') {
    if (S.md < 10) {
      S.conf = Math.min(100, S.conf + 2);
      a = 'The board agrees to give you time.';
    } else {
      S.conf = Math.max(0, S.conf - 2);
      a = 'The board feels time is up.';
    }
  } else if (k == 'm1' && p && p.inj) {
    if (S.cash >= 200) {
      tx('Treatment', -200);
      p.inj = Math.max(0, p.inj - 2);
      a = 'Accelerated rehab: ' + p.n + ' will be back sooner.';
    } else a = 'Insufficient credits.';
  } else if (k == 'm2' && p && p.nz) {
    if (S.cash >= 150) {
      tx('Treatment', -150);
      p.nz.l = Math.max(0.5, p.nz.l - 1);
      a = 'Closer monitoring: faster adaptation.';
    } else a = 'Insufficient credits.';
  } else if (k == 'p1') {
    S.conf = Math.min(100, S.conf + 1);
    a = 'Measured article: opinion remains favourable.';
  } else if (k == 'p2') {
    if (Math.random() < 0.5) {
      S.conf = Math.min(100, S.conf + 3);
      a = 'Your remarks hit home: the supporters applaud.';
    } else {
      S.conf = Math.max(0, S.conf - 3);
      a = 'Your remarks backfire: controversy.';
    }
  } else if (k == 'p3') {
    S.conf = Math.min(100, S.conf + 1);
    me().sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + 2)));
    a = 'The stands love your dedication: the mood is set fair. (Morale +2 · Board confidence +1)';
  } else if (k == 'p4') {
    me().sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + 3)));
    S.conf = Math.max(0, S.conf - 1);
    a = 'Your ambitions fire up the dressing room, but the board now expects results. (Morale +3 · Board confidence −1)';
  } else if (k == 'p5') {
    S.conf = Math.min(100, S.conf + 2);
    a = 'You own it: the board appreciates your clear-sightedness. (Board confidence +2)';
  } else if (k == 'p6') {
    me().sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + 3)));
    a = 'The dressing room appreciates you standing up for it. (Morale +3)';
  } else if (k == 'p7') {
    S.pm = 1;
    me().sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + 1)));
    a = 'New bet: you promise victory again in the next match. (Bet on victory · Morale +1)';
  } else if (k == 'p8') {
    me().sq.forEach((p) => (p.mo = Math.min(100, (p.mo ?? 60) + 2)));
    a = 'You promise to make up for it: the group rallies. (Morale +2)';
  } else if (k == 'f1') {
    if (sqN(me()) >= 15) a = 'Squad full (15 players).';
    else if (S.cash >= 300) {
      tx('Academy', -300);
      youth1();
      a = 'An extra signing joins the squad.';
    } else a = 'Insufficient credits.';
  }
  m.b += '\n\n↩️ Your reply: ' + lab + '\n' + F(m).n + ' : ' + a;
  m.r = 1;
  save();
  render();
}
// Marque tous les messages comme lus.
function mReadAll() {
  S.mail.forEach((m) => (m.u = 0));
  save();
  render();
}
// MENU D'ACCUEIL : carrière, chargement, éditeur, tutoriel, visite guidée, vidéo.
// Image de la tuile « Continuer la carrière » selon le club joué. Les clubs sans image dédiée utilisent l'image par défaut.
// Pour ajouter un club : 'Nom du club': ['img/equipes/fichier.jpg', 'cadrage CSS (x y)'].
const TEAM_IMG = {
  'Snow Kids': ['img/equipes/snow-kids.jpg', '0% 12%'],
  Shadows: ['img/equipes/shadows.jpg', '54% 22%'],
  Lightnings: ['img/equipes/lightnings.jpg', '57% 14%'],
  Wambas: ['img/equipes/wambas.jpg', '52% 16%'],
  Pirates: ['img/equipes/pirates.jpg', '50% 24%'],
  Rykers: ['img/equipes/rykers.jpg', '38% 22%'],
  'Tigres Rouges': ['img/equipes/tigres-rouges.jpg', '58% 14%'],
  Elektras: ['img/equipes/elektras.jpg', '49% 10%'],
  Xenons: ['img/equipes/xenons.jpg', '57% 14%'],
  'Team Paradisia': ['img/equipes/team-paradisia.jpg', '52% 14%'],
  Cyclopes: ['img/equipes/cyclopes.jpg', '51% 18%'],
  Technodroids: ['img/equipes/technodroids.jpg', '50% 12%'],
};
const TEAM_IMG_DEF = ['img/equipes/defaut.jpg', '58% 18%'];
function teamPh(n) {
  const [u, pos] = TEAM_IMG[n] || TEAM_IMG_DEF;
  return `<span class="ph tph" style="background-image:url('${u}');background-position:${pos}"></span>`;
}
function menuView() {
  const au0 = slotMeta('gmauto'),
    au = au0 && (au0.dv || 0) >= 2 ? au0 : null,
    has = !!S;
  const nw = V.nw
    ? `<div class="mo" onclick="V.nw=0;render()"><div class="card" style="max-width:480px;width:100%;max-height:90vh;overflow:auto" onclick="event.stopPropagation()"><b style="font-size:18px">✨ What's new</b><div class="mu" style="margin:2px 0 8px">Version ${GV}</div><div style="border:1px solid #e0457b;background:#e0457b1a;border-radius:10px;padding:8px 10px;margin:0 0 10px;line-height:1.4"><b>⚠ Old saves</b><br>Games created before the League with divisions are no longer compatible with this version of the game. Start a new career to enjoy the new features.</div><ul style="line-height:1.45;margin:0 0 12px;padding-left:18px"><li><b>Volume from 0 to 100%</b>: sounds and music are set one percent at a time, with the value shown next to the slider.</li><li><b>A volume that follows your ear</b>: 20% really sounds like 20% of the maximum, and every percent counts as much as the others.</li><li><b>Smooth slider</b>: the bar fills under your finger, the handle grows while you hold it, the sound changes without crackling; bigger slider on tablet and mobile.</li><li><b>20% at launch</b>: each time the game opens, sounds and music go back to 20%.</li><li><b>The game reacts to your actions</b>: a ✓ on the button you touched, the budget rolling with the amount earned or spent, a vibration on mobile for purchases.</li><li><b>Smooth transitions</b>: cards that grow from their row, clubs sliding in the table, icons that transform, bounce at the bottom of the page.</li><li><b>Big button on tablet and mobile</b>: “Continue” and “Play the match” at the bottom of the screen, under your thumb.</li><li><b>Starter deck fixed</b>: the 14 teams of the series are offered again in Galactik Cartes.</li><li><b>Stronger security</b>: imported saves are checked, booster prices are controlled.</li></ul><button class="p" onclick="V.nw=0;render()">Close</button></div></div>`
    : '';
  const ins = V.ins
    ? `<div class="mo" onclick="V.ins=0;render()"><div class="card" style="max-width:460px;width:100%" onclick="event.stopPropagation()"><b style="font-size:18px">📥 Download and install on PC</b><p class="mu">Two ways to play outside your default browser:</p><p><b>1. Download</b>: a folder to extract, with a Windows launcher.</p><div class="ctl"><button class="p" onclick="pcDl()">⬇ Download for PC (.zip)</button>${PWA ? '<button onclick="pwaI();V.ins=0;render()">Install now</button>' : ''}</div><p class="mu">${V.pcm || 'The folder contains the game and a Windows launcher that opens it in its own window (Edge or Chrome), without touching your default browser.'}</p><p><b>2. Install as an app</b>:</p><ol style="line-height:1.5;padding-left:20px"><li>Open the game in <b>Chrome</b> or <b>Edge</b>, straight from its link.</li><li>Click the install icon to the right of the address bar, or the ⋮ menu then <b>“Install Galactik Manager”</b>.</li></ol><p class="mu">If the option doesn't appear, the browser doesn't offer it for this page. Firefox and Safari don't allow this installation on PC.</p><button onclick="V.ins=0;V.pcm='';render()">Close</button></div></div>`
    : '';
  const mob = V.mob
    ? `<div class="mo" onclick="V.mob=0;render()"><div class="card" style="max-width:460px;width:100%;max-height:90vh;overflow:auto" onclick="event.stopPropagation()"><b style="font-size:18px">📲 Install on mobile or tablet</b><p class="mu">The game can be installed like a real app: icon on the home screen, full screen, and it even works offline once loaded.</p>${PWA ? '<div class="ctl"><button class="p" onclick="pwaI();V.mob=0;render()">Install now</button></div>' : ''}<p><b>🤖 Android (Chrome)</b></p><ol style="line-height:1.5;padding-left:20px;margin-top:0"><li>Open the game from its link in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu, then <b>“Install app”</b> (or “Add to Home screen”).</li></ol><p><b>🍎 iPhone / iPad (Safari)</b></p><ol style="line-height:1.5;padding-left:20px;margin-top:0"><li>Open the game in <b>Safari</b> (not in another browser).</li><li>Tap <b>Share</b> (the square with an arrow), then <b>“Add to Home Screen”</b>.</li></ol><p class="mu">The game must be opened from its link, not from a downloaded file. Tip: on a tablet, switch to landscape mode.</p><button class="p" onclick="V.mob=0;render()">Close</button></div></div>`
    : '';
  let oldw = 0;
  try {
    oldw = !localStorage.getItem('gmoldw') && SL.some((k) => {
      const q = slotMeta(k);
      return q && (q.dv || 0) < 2;
    });
  } catch (e) {}
  const owb =
    oldw && !V.nw && !V.rm
      ? `<div class="mo"><div class="card" style="max-width:440px;width:100%"><b style="font-size:18px">⚠ Old saves</b><p>The game has changed a lot with the new League with divisions (60 clubs, promotion and relegation, licence, foreign player quota). Games created with a previous version are no longer compatible and can no longer be loaded.</p><p class="mu">They remain visible in “Load a game”: you can export them to a file or delete them. Start a new career to discover the League.</p><button class="p" onclick="try{localStorage.setItem('gmoldw','1')}catch(e){};render()">Got it</button></div></div>`
      : '';
  const rmb = V.rm
    ? `<div class="mo" onclick="V.rm=0;render()"><div class="card" style="max-width:480px;width:100%;max-height:90vh;overflow:auto" onclick="event.stopPropagation()"><b style="font-size:18px">🚀 Roadmap</b><div class="mu" style="margin:2px 0 10px">What's coming next, in the planned order.</div><div class="rmt">${RMP.map(([t, d, st], i) => `<div class="rmn"><i class="rmd"></i><div><b>${t}</b> <span class="chp rms">${st}</span><div class="mu">${d}</div></div></div>`).join('')}</div><button class="p" onclick="V.rm=0;render()">Close</button></div></div>`
    : '';
  const bye = V.bye
    ? `<div class="mo" style="background:#000d"><div class="card" style="max-width:420px;text-align:center"><div style="font-size:44px">👋</div><b style="font-size:20px">See you soon, manager!</b><p class="mu">${has ? 'Your game has been saved automatically. ' : ''}You can close this tab.</p><button class="p" onclick="V.bye=0;render()">Back to the menu</button></div></div>`
    : '';
  // Tuile du menu : classe de couleur, contenu décoratif, titre, sous-titre, action, aide.
  const T = (c, x, t, d, on, hk) =>
      `<div class="gt ${c}" role="button" tabindex="0" onclick="${on}" onkeydown="if(event.key=='Enter')this.click()">${x}<b>${t}${hk ? hp(hk) : ''}</b><small>${d}</small></div>`,
    O = (ic, t, d, on, hk) =>
      `<div class="gt gb" role="button" tabindex="0" onclick="${on}" onkeydown="if(event.key=='Enter')this.click()"><span class="gbo">${ic}</span><b>${t}${hk ? hp(hk) : ''}</b><small>${d}</small></div>`,
    PH = '<span class="ph"></span>',
    rq = has ? mailReq().length : 0,
    ur = has ? S.mail.filter((m) => m.u && !m.x).length : 0,
    cont = has
      ? T('m c1', `${teamPh(me().name)}<span class="bd">${me().em}</span>`, 'Continue career', `${me().name} · season ${S.season} · matchday ${Math.min(S.md + 1, S.fx.length)}/${S.fx.length}${rq ? `<br>${rq} mail${rq > 1 ? 's' : ''} to handle` : ur ? `<br>${ur} unread${ur > 1 ? 's' : ''}` : ''}`, 'V.menu=0;render()', 'm_cont')
      : au
        ? T('m c1', `${teamPh(au.t)}<span class="bd">▶</span>`, 'Resume the autosave', `${au.t} · season ${au.sn} · matchday ${au.md + 1} · ${au.dt}`, "slotAct('l',0)", 'm_cont')
        : T('m c1 off', `${PH}<span class="bd">–</span>`, 'Continue career', 'No game in progress. Start a new career.', '', 'm_cont');
  return `<div class="mm"><div class="mbg"></div><div class="mw gx gxa2"><div class="mh"><h1>GFM</h1><small class="gv">${GV}</small><span class="gxi">${[['V.nw=1', '✨', 'What\'s new', 'm_news'], ['V.rm=1', '🚀', 'Roadmap', 'm_road'], ...(PWAS() ? [] : [['V.mob=1', '📲', 'Install on mobile / tablet', 'm_mob']]), ['V.fb=1', '💬', 'Report a bug / an idea', 'm_fb'], ...(PWAS() || !PCON ? [] : [['pwaI()', '📥', 'Download / install on PC', 'm_inst']]), ['V.stp=1', '⚙️', 'Settings', 'm_pref'], ...(LANGOK() ? [[`setLang('${LANG() == 'en' ? 'fr' : 'en'}')`, '🌐', LANG() == 'en' ? 'Français' : 'English', 'm_lang']] : []), ['quit()', '⏻', 'Quit', 'm_quit']].map(([f, ic, t, k]) => `<button class="gxb" onclick="${f};render()" title="${t}" aria-label="${t}">${ic}<span>${t}</span></button>`).join('')}</span></div><div class="mtg">${cont}${T('m c2', `${PH}<span class="bd">+</span>`, 'New career', '60 clubs · 6 divisions', 'menuNew()', 'm_new')}${T('m ch', '', 'Load a game', '5 slots and autosave', "V.sv=1;V.sn='';render()", 'm_load')}${T('n md', '', 'Mod editor', 'Teams, players, Fluxes, colours', 'V.menu=0;V.ed=1;V.et=null;render()', 'm_ed')}${T('n tu', '', 'Tutorial', 'Squad, tactics, Fluxes, finances', 'V.hv=1;V.menu=0;render()', 'm_tuto')}${T('n v', '', 'Guided tour', TOURL().length + ' steps with Clamp', 'menuTour()', 'm_tour')}${O('▶', 'Discover the series', 'Video by @andsboy · 14 min · YouTube (French)', "window.open('https://www.youtube.com/watch?v=3w1j_jVfzYE','_blank','noopener')", 'm_vid')}${O('⚙️', 'Settings', '', 'V.stp=1;render()', 'm_pref')}${O('⏻', 'Quit', '', 'quit()', 'm_quit')}</div><div class="gxz"><div class="gxc"><span>60 clubs</span><span>6 divisions</span><span>2 competitions</span><span>7-a-side</span></div><div class="gxw"><b>Unofficial fan project</b> · free and entirely non-profit · not affiliated with the rights holders of “Galactik Football”.</div><div class="gxf">${legLinks()}</div></div></div>${nw}${rmb}${owb}${mob}${ins}${bye}</div>`;
}
// Bouton « Quitter » : sauvegarde automatique puis message d'au revoir.
function quit() {
  if (S) autosave();
  V.bye = 1;
  render();
}
// Enregistre la partie en cours dans le navigateur (emplacement principal).
function save() {
  if (!S && V.fmp) return;
  try {
    localStorage.setItem('gm6', ser());
  } catch (e) {}
}
try {
  V.vw = localStorage.getItem('gmvw') || 'c';
} catch (e) {}
try {
  MOD = JSON.parse(localStorage.getItem('gmmod')) || MOD;
  // Sécurité : les équipes enregistrées repassent par le même filtre qu'à l'import.
  MOD = { teams: (Array.isArray(MOD.teams) ? MOD.teams : []).map((t) => fmClean(t)).filter(Boolean).slice(0, 60).map((t) => (delete t._f, t)) };
} catch (e) {
  MOD = { teams: [] };
}
lgInherit();
applyMod();
try {
  S = hyd(JSON.parse(localStorage.getItem('gm6')));
  mkSync();
  useT();
  natSyncAll();
  if (!S.teams.every((t) => FX[t.name])) throw 0;
} catch (e) {
  S = null;
  if (localStorage.getItem('gm6')) V.fmp = 1;
}
loadFileMods();
try {
  if (!localStorage.getItem('gm_intro2')) V.intro = 1;
} catch (e) {}
render();
