// ======================================================================
// ENCHÈRES EN DIRECT AU MERCATO
// Quand vous faites une offre pour un joueur très convoité, un club rival peut surenchérir en
// temps réel pendant 20 secondes. Le gagnant obtient l'accord du club vendeur au prix final ;
// le joueur examine ensuite vos conditions personnelles comme d'habitude.
// ======================================================================
const AUC_T = 20000, // durée de l'enchère (ms)
  AUC_EXT = 4000; // une offre dans les dernières secondes relance le chrono à 4 s
// Joueur très convoité : niveau 78 ou plus, personnage de la série ou carte prismatique.
const aucHot = (p) => !!p && (p.o >= 78 || p.rare || p.pr);
let AUCI = null;
// Appelée au dépôt d'une offre : lance une enchère si un club rival s'en mêle. Renvoie vrai si l'enchère démarre.
function aucTry(x, p) {
  try {
    if (!aucHot(p) || V.auc || Math.random() > 0.7) return false;
    const ow = plOwner(p.n),
      R = S.teams.filter((t) => t !== me() && t !== ow && !t.nat && t.name != MKD.n && (t.sq || []).length < 15);
    if (!R.length) return false;
    const rv = R[(Math.random() * R.length) | 0],
      pr = price(p),
      max = Math.round(Math.max(pr, x.fee) * (1.06 + Math.random() * 0.3));
    if (max <= x.fee) return false;
    V.auc = { x, rv: rv.name, bid: x.fee, lead: 'me', max, step: Math.max(10, Math.round(pr * 0.05)), end: performance.now() + AUC_T, nx: performance.now() + 1200 + Math.random() * 2000, lg: [['me', x.fee]], res: null };
    V.of = null;
    clearInterval(AUCI);
    AUCI = setInterval(aucTick, 100);
    render();
    return true;
  } catch (e) {
    return false;
  }
}
function aucTick() {
  const A = V.auc;
  if (!A || A.res) return clearInterval(AUCI);
  const now = performance.now(),
    left = A.end - now;
  // Le rival relance quand vous menez, tant que le prix reste sous son maximum.
  if (A.lead == 'me' && now >= A.nx) {
    const nb = A.bid + A.step * (Math.random() < 0.3 ? 2 : 1);
    if (nb <= A.max) {
      A.bid = nb;
      A.lead = 'rv';
      A.lg.push(['rv', nb]);
      if (left < AUC_EXT) A.end = now + AUC_EXT;
      try {
        sfx('ui');
      } catch (e) {}
      render();
    } else A.nx = Infinity; // le rival a atteint sa limite : il ne relancera plus
  }
  if (now >= A.end) return aucEnd(A.lead == 'me');
  const t = document.getElementById('aucT');
  if (t) t.textContent = Math.max(0, left / 1000).toFixed(1) + ' s';
  const b = document.getElementById('aucBar');
  if (b) b.style.width = Math.max(0, Math.min(100, (left / AUC_T) * 100)) + '%';
}
// Vous surenchérissez.
function aucBid() {
  const A = V.auc;
  if (!A || A.res || A.lead == 'me') return;
  const nb = A.bid + A.step;
  if (nb + A.x.sb > S.cash) return;
  A.bid = nb;
  A.lead = 'me';
  A.lg.push(['me', nb]);
  const now = performance.now();
  if (A.end - now < AUC_EXT) A.end = now + AUC_EXT;
  A.nx = now + 700 + Math.random() * 2300;
  render();
}
function aucQuit() {
  const A = V.auc;
  if (!A || A.res) return;
  aucEnd(false);
}
function aucEnd(win) {
  const A = V.auc;
  clearInterval(AUCI);
  if (!A || A.res) return;
  const x = A.x,
    n = x.n;
  A.res = win ? 'win' : 'lose';
  if (win) {
    // Le club vendeur accepte le prix final ; le joueur examine ensuite vos conditions.
    x.fee = A.bid;
    x.st = 'pl';
    x.dr = S.day + 1;
    S.no = S.no || [];
    S.no.unshift(x);
    if (S.no.length > 30) S.no.length = 30;
    mail('Enchère remportée : ' + n, `Vous remportez l’enchère face à ${A.rv} pour ${n}, à ${money(A.bid)}. ${x.cl} accepte ce montant. ${n} va maintenant examiner vos conditions personnelles (Transferts > Offres).`);
  } else {
    // Le club rival enlève le joueur.
    const ow = plOwner(n),
      rv = S.teams.find((t) => t.name == A.rv),
      p = plFindS(n);
    if (rv && p && rv.sq.length < 15) {
      if (ow) rmP(ow, p);
      else S.mkt = (S.mkt || []).filter((q) => q !== p);
      rv.sq.push(p);
      try {
        join(p, rv);
        autoLU(rv);
      } catch (e) {}
      S.lt = S.lt || [];
      S.lt.unshift({ n: p.n, p: p.p, r: p.o, f: ow ? ow.name : 'Agent libre', t: rv.name, a: A.bid, s: S.season, d: S.day });
      if (S.lt.length > 40) S.lt.length = 40;
    }
    mail('Enchère perdue : ' + n, `${A.rv} l’emporte et recrute ${n} pour ${money(A.bid)}. Votre offre n’a pas été retenue.`);
  }
  V.mt = 'of';
  save();
  render();
}
// Fenêtre de l'enchère.
function aucBox() {
  const A = V.auc;
  if (!A) return '';
  const x = A.x,
    left = Math.max(0, (A.end - performance.now()) / 1000),
    nb = A.bid + A.step,
    can = nb + x.sb <= S.cash,
    me_ = A.lead == 'me';
  if (A.res)
    return `<div class="mo auc"><div class="card auw"><b style="font-size:20px">${A.res == 'win' ? 'Enchère remportée !' : 'Enchère perdue'}</b><div style="margin:8px 0">${A.res == 'win' ? `Vous obtenez l’accord pour <b>${x.n}</b> à <b>${A.bid}</b> crédits. Le joueur examine maintenant vos conditions personnelles.` : `<b>${A.rv}</b> recrute <b>${x.n}</b> pour ${money(A.bid)}.`}</div><button class="p" onclick="V.auc=null;render()">Fermer</button></div></div>`;
  return `<div class="mo auc"><div class="card auw"><div class="ctl" style="justify-content:space-between"><b style="font-size:18px">Enchère en direct · ${x.n} ${hp('auc')}</b><span class="mu">${x.cl}</span></div>
<div class="mu">${A.rv} veut aussi ce joueur et surenchérit ! Le plus offrant obtient l’accord du club. Chaque offre dans les dernières secondes relance le chrono à 4 s.</div>
<div class="aut"><span id="aucT">${left.toFixed(1)} s</span><div class="aub"><i id="aucBar" style="width:${Math.min(100, (left * 1000 * 100) / AUC_T)}%"></i></div></div>
<div class="aup"><div class="${me_ ? 'lead' : ''}"><small>Votre offre</small><b>${me_ ? A.bid : A.lg.filter((l) => l[0] == 'me').pop()[1]}</b></div><div class="${me_ ? '' : 'lead'}"><small>${A.rv}</small><b>${me_ ? (A.lg.filter((l) => l[0] == 'rv').pop() || [0, '—'])[1] : A.bid}</b></div></div>
<div class="mu" style="text-align:center">${me_ ? 'Vous menez : tenez jusqu’à la fin du chrono.' : `${A.rv} mène avec ${money(A.bid)}.`} Crédits disponibles : ${S.cash} (prime de signature ${x.sb} comprise dans le calcul).</div>
<div class="ctl" style="justify-content:center"><button class="p" onclick="aucBid()" ${me_ || !can ? 'disabled' : ''}>Surenchérir : ${money(nb)}</button><button onclick="aucQuit()">Abandonner</button></div>
<div class="aul">${A.lg
    .slice(-6)
    .reverse()
    .map((l) => `<div><span>${l[0] == 'me' ? 'Vous' : A.rv}</span><b>${money(l[1])}</b></div>`)
    .join('')}</div></div></div>`;
}
