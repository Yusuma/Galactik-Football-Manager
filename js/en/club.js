// ======================================================================
// L'AMBIANCE DU CLUB
// 1) Tifo des supporters : avant un grand match (derby, classico, demi-finale ou finale de coupe),
//    vous composez la bannière des supporters (motif, couleurs, slogan). Elle est déployée dans la
//    tribune du terrain 2D pendant le match et donne Moral +3 à tout l'effectif. Facultatif.
// 2) Hall of Fame : les grands joueurs qui prennent leur retraite au club deviennent des légendes
//    (Galerie). Vous pouvez retirer leur numéro et leur ériger une statue (billetterie +3 % chacune).
// ======================================================================

// ---------- 1. Tifo des supporters ----------
const TIFO_M = [
  ['et', 'Stars'],
  ['ec', 'Lightning'],
  ['fl', 'Flames'],
  ['va', 'Waves'],
  ['pl', 'Planet'],
  ['da', 'Checkerboard'],
];
const TIFO_S = ['Together to the end', 'Proud of our colours', 'The Flux is with us', 'This is our home', 'Stronger than anything', 'One team, one heart', 'Never without you'];
const TIFO_MO = 3; // bonus de moral pour tout l'effectif
const tifoEsc = (s) => String(s || '').replace(/[<>&"'`\\]/g, '').slice(0, 26);
const tifoX = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Dessin de la bannière (SVG 300 × 80) : sert à l'aperçu, à la Galerie et à la tribune du terrain 2D.
function tifoSvg(T, w) {
  const a = T.sw ? T.b : T.a,
    b = T.sw ? T.a : T.b,
    s = tifoX(tifoEsc(T.s) || ' ');
  let p = '';
  const star = (cx, cy, r) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r,
        an = -Math.PI / 2 + (i * Math.PI) / 5;
      d += (i ? 'L' : 'M') + (cx + rr * Math.cos(an)).toFixed(1) + ' ' + (cy + rr * Math.sin(an)).toFixed(1);
    }
    return `<path d="${d}Z" fill="${b}"/>`;
  };
  if (T.m == 'et') p = star(34, 40, 26) + star(266, 40, 26) + star(80, 16, 8) + star(220, 16, 8) + star(80, 66, 7) + star(220, 66, 7);
  else if (T.m == 'ec') p = [20, 250].map((x) => `<path d="M${x + 18} 4 L${x} 44 L${x + 16} 44 L${x + 6} 78 L${x + 34} 30 L${x + 18} 30 L${x + 28} 4Z" fill="${b}"/>`).join('');
  else if (T.m == 'fl')
    p = Array.from({ length: 10 }, (_, i) => {
      const x = i * 30 + 15;
      return `<path d="M${x - 14} 80 Q${x - 12} 52 ${x} ${44 + (i % 3) * 6} Q${x + 12} 52 ${x + 14} 80Z" fill="${b}" opacity=".85"/>`;
    }).join('');
  else if (T.m == 'va') p = [58, 70].map((y, j) => `<path d="M0 ${y} ${Array.from({ length: 10 }, (_, i) => `Q${i * 30 + 15} ${y - 10 + j * 4} ${i * 30 + 30} ${y}`).join(' ')} L300 80 L0 80Z" fill="${b}" opacity="${j ? 1 : 0.55}"/>`).join('');
  else if (T.m == 'pl') p = [36, 264].map((x) => `<circle cx="${x}" cy="40" r="20" fill="${b}"/><ellipse cx="${x}" cy="40" rx="32" ry="8" fill="none" stroke="${b}" stroke-width="3" transform="rotate(-18 ${x} 40)"/>`).join('');
  else if (T.m == 'da')
    p = Array.from({ length: 30 }, (_, i) => {
      const cx = i % 15,
        cy = (i / 15) | 0;
      return (cx + cy) % 2 ? `<rect x="${cx * 20}" y="${cy * 64}" width="20" height="16" fill="${b}"/>` : '';
    }).join('');
  const fs = s.length <= 16 ? 24 : Math.max(13, Math.floor(380 / s.length));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80"${w ? ` width="${w}"` : ''} style="display:block;max-width:100%;border-radius:6px"><rect width="300" height="80" fill="${a}"/>${p}<text x="150" y="${40 + fs * 0.35}" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="#fff" stroke="#000" stroke-opacity=".55" stroke-width="3" paint-order="stroke">${s.toUpperCase()}</text></svg>`;
}
// Image de la bannière pour le terrain 2D (gardée en mémoire, jamais enregistrée dans la sauvegarde).
const TIFOI = {};
function tifoImg(T) {
  if (!T) return null;
  const k = T.m + T.a + T.b + T.sw + T.s;
  if (!TIFOI[k]) {
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tifoSvg(T));
    TIFOI[k] = im;
  }
  return TIFOI[k];
}
// Dessine la bannière dans la tribune du haut (appelé par le décor du terrain 2D).
function tifoDraw(c, M, W, H, my) {
  try {
    const im = M && M.tifo && tifoImg(M.tifo);
    if (!im || !im.complete || !im.naturalWidth) return;
    const h = Math.max(12, my - 10),
      w = Math.min(W * 0.42, h * 3.75),
      x = (W - w) / 2,
      y = (my - 6 - h) / 2;
    c.save();
    c.shadowColor = '#000a';
    c.shadowBlur = 6;
    c.drawImage(im, x, y, w, h);
    c.restore();
  } catch (e) {}
}
const tifoOk = (M) => !!(M && M.tifo && (() => {
  const im = tifoImg(M.tifo);
  return im && im.complete && im.naturalWidth;
})());
// Grand match ? Derby / classico, ou demi-finale / finale de coupe.
function tifoBig(M, cupQ) {
  if (!M || M.t.indexOf(me()) < 0) return '';
  if (cupQ) return cupQ == 2 ? 'the final' : cupQ == 4 ? 'the semi-final' : '';
  const o = M.t[0] === me() ? M.t[1] : M.t[0];
  return M.dby == 'C' ? 'the classico against ' + o.name : M.dby ? 'the derby against ' + o.name : '';
}
// Appelée avant votre match : propose de composer le tifo si c'est un grand match.
function tifoTry(M, cupQ) {
  try {
    const why = tifoBig(M, cupQ);
    if (!why || M.tifo || S.tifoD === S.season + ':' + S.ctx + ':' + S.md + ':' + (cupQ || 0)) return;
    S.tifoD = S.season + ':' + S.ctx + ':' + S.md + ':' + (cupQ || 0);
    const k = kitOf(me()),
      L = S.tifo || {};
    V.tifo = { why, m: L.m || 'et', a: k.a, b: k.b, sw: !!L.sw, s: L.s || TIFO_S[0] };
  } catch (e) {}
}
function tifoSet(k, v) {
  if (!V.tifo) return;
  V.tifo[k] = k == 's' ? tifoEsc(v) : v;
  if (k == 's') {
    const pv = document.getElementById('tifoPv');
    if (pv) return (pv.innerHTML = tifoSvg(V.tifo));
  }
  render();
}
function tifoGo(ok) {
  const T = V.tifo,
    M = V.m;
  V.tifo = null;
  if (ok && T && M) {
    const t = me(),
      d = { m: T.m, a: T.a, b: T.b, sw: T.sw, s: tifoEsc(T.s) || TIFO_S[0] };
    M.tifo = d;
    S.tifo = { m: d.m, sw: d.sw, s: d.s };
    S.tifoN = (S.tifoN || 0) + 1;
    S.tifoL = { ...d, w: T.why, y: YR() };
    t.sq.forEach((p) => (p.mo = Math.max(0, Math.min(100, (p.mo ?? 60) + TIFO_MO))));
    tifoImg(d);
    try {
      M.lg.push(`🎌 The supporters unfurl their tifo: “${d.s}”. (Morale +${TIFO_MO} for the whole squad)`);
    } catch (e) {}
    ntf({ i: 'star', l: 'Tifo unfurled', t: '« ' + d.s + ' »', s: 'Morale +' + TIFO_MO + ' for the whole squad', d: 3500 });
  }
  save();
  render();
}
// Fenêtre de composition du tifo (s'affiche après une éventuelle scène de vestiaire).
function tifoBox() {
  const T = V.tifo;
  if (!T || V.ves || V.pc || !V.m) return '';
  return `<div class="mo tifm"><div class="card tifw"><div class="mu" style="text-transform:uppercase;letter-spacing:.14em">Supporters' tifo</div><h2 style="margin:4px 0">The supporters are preparing for ${T.why} ${hp('tifo')}</h2><div class="mu">Design their banner: it will be unfurled in the stand during the match. The whole squad gains Morale +${TIFO_MO}. It's optional.</div>
<div id="tifoPv" class="tifpv">${tifoSvg(T)}</div>
<div class="tifl">Pattern</div><div class="tifo">${TIFO_M.map(([k, n]) => `<button class="${T.m == k ? 'p' : ''}" onclick="tifoSet('m','${k}')">${n}</button>`).join('')}</div>
<div class="tifl">Colours</div><div class="tifo"><button onclick="tifoSet('sw',${T.sw ? 0 : 1})">⇄ Swap the club colours</button></div>
<div class="tifl">Slogan (26 characters max)</div><div class="tifo">${TIFO_S.map((x) => `<button class="${T.s == x ? 'p' : ''}" data-s="${x}" onclick="tifoSet('s',this.dataset.s);render()">${x}</button>`).join('')}</div>
<input class="tifi" maxlength="26" value="${tifoX(T.s)}" oninput="tifoSet('s',this.value)" placeholder="Your slogan">
<div class="ctl" style="justify-content:center;margin-top:10px"><button class="p" onclick="tifoGo(1)">Unfurl the tifo</button><button onclick="tifoGo(0)">Not this time</button></div></div></div>`;
}

// ---------- 2. Hall of Fame ----------
const HOF_ST = 300, // prix d'une statue
  HOF_MX = 3, // statues au stade au maximum
  HOF_G = 0.03; // billetterie +3 % par statue
// Légende du club : au moins 5 saisons au club, ou 60 buts + passes décisives, ou 2 titres individuels.
const hofOk = (r) => !!r && ((r.ys || 0) >= 5 || (r.g || 0) + (r.a || 0) >= 60 || (r.tt || []).length >= 2);
const hofL = () => (S && S.ret ? S.ret.filter(hofOk) : []);
const hofSt = () => hofL().filter((r) => r.stat).length;
// Bonus de billetterie des statues (utilisé par gate()).
const hofGate = () => 1 + HOF_G * (S ? hofSt() : 0);
// Numéros retirés du club (personne ne les reçoit plus, dans la Ligue).
const hofNums = () => hofL().filter((r) => r.rn && r.nk != 'nc').map((r) => r.num);
// Joueurs actuels qui remplissent déjà les conditions (ils entreront au Hall of Fame à leur retraite).
function hofNext() {
  try {
    return me()
      .sq.map((p) => {
        const cr = p.cr || {},
          o = p.ss || {};
        return { n: p.n, ys: p.ys || 0, g: (cr.g || 0) + (p.g || 0), a: (cr.a || 0) + (o.a || 0), tt: p.tt || [] };
      })
      .filter(hofOk);
  } catch (e) {
    return [];
  }
}
function hofNum(i) {
  const r = hofL()[i];
  if (!r || r.rn) return;
  r.rn = 1;
  r.nk = r.nk || 'num';
  mail('Number retired: ' + r.num, `Number ${r.num} of ${r.n} is retired. No club player will ever wear it again.`);
  save();
  render();
}
function hofStat(i) {
  const r = hofL()[i];
  if (!r || r.stat || hofSt() >= HOF_MX || S.cash < HOF_ST) return;
  r.stat = YR();
  tx('Statue of ' + r.n, -HOF_ST);
  mail('A statue for ' + r.n, `The statue of ${r.n} is unveiled in front of the stadium. Supporters come to see it: ticketing +${Math.round(HOF_G * 100)}% at every home match.`);
  save();
  render();
}
// Section de la Galerie.
function hofGal(sec) {
  const L = hofL(),
    k = kitOf(me()),
    ns = hofSt(),
    nx = hofNext();
  const body = L.length
    ? L.map((r, i) => {
        const tt = (r.tt || []).length;
        return `<div class="hofc"><div class="hofj">${jersey(k, r.num, r.n, 56)}</div><div class="hofb"><b>${r.n}</b><small>${RTP[r.p] || r.p} · ${r.ys || 0} season${(r.ys || 0) > 1 ? 's' : ''} at the club · retired ${r.y}</small><small>${r.g || 0} goal${(r.g || 0) > 1 ? 's' : ''} · ${r.a || 0} assist${(r.a || 0) > 1 ? 's' : ''} assist${(r.a || 0) > 1 ? 's' : ''} · rating ${r.o || '?'}${tt ? ` · ${tt} title${tt > 1 ? 's' : ''}` : ''}</small><div class="hofx">${r.rn ? `<span class="hoft">N° ${r.num} retired</span>` : `<button onclick="hofNum(${i})" title="No club player will wear this number again">Retire no. ${r.num}</button>`}${r.stat ? `<span class="hoft">🗿 Statue (${r.stat})</span>` : `<button onclick="hofStat(${i})" ${ns >= HOF_MX || S.cash < HOF_ST ? 'disabled' : ''} title="Ticketing +${Math.round(HOF_G * 100)}% at every home match (${HOF_MX} statues max)">Statue · ${money(HOF_ST)}</button>`}</div></div></div>`;
      }).join('')
    : `<div class="mu" style="padding:4px 2px">No legends yet. Any player who retires at the club after at least 5 seasons, or with 60 goals + assists, or 2 individual titles, enters the Hall of Fame.</div>`;
  const ex =
    `<div class="mu" style="margin:0 0 8px">${hp('hof')} Statues at the stadium: ${ns} / ${HOF_MX} (billetterie +${Math.round(ns * HOF_G * 100)} %).${nx.length ? ` On the way to the Hall of Fame: ${nx.map((p) => p.n).join(', ')}.` : ''}</div>` +
    (S.tifoL ? `<div class="hoftf"><div class="mu">Supporters' latest tifo (${S.tifoL.w}, ${S.tifoL.y}) · ${S.tifoN || 1} unfurled${(S.tifoN || 1) > 1 ? 's' : ''} in total</div>${tifoSvg(S.tifoL, 300)}</div>` : '');
  return sec('Hall of Fame', L.length ? L.length + ' legend' + (L.length > 1 ? 's' : '') : '', body, ex);
}
function hofGalStat() {
  const n = hofL().length;
  return `<div ${gsGo('Hall of Fame')}><b>${n}</b>legend${n > 1 ? 's' : ''} of the club</div>`;
}
