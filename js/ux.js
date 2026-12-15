// ======================================================================
// EXPÉRIENCE DE JEU (UI / UX) — 1.51.2.3
// Le jeu reconstruit tout l'écran à chaque clic (render). Ce fichier fait en sorte que l'œil ne
// le voie pas : il photographie la position des éléments importants juste avant, puis les anime
// de leur ancienne forme vers la nouvelle (au lieu de les remplacer d'un coup).
//   • data-fk="clé"  : élément suivi (même clé avant / après = il glisse ou grandit vers sa place).
//   • data-fo="clé"  : élément qui « naît » d'un autre (une fiche qui grandit depuis sa ligne).
//   • data-ic="état" : icône d'un élément suivi ; si l'état change, passage avec un petit flou.
//   • fenêtres (.mo, .pfm) : elles glissent à l'écran la première fois seulement.
// Règles : retour visible quand une action réussit (uxOk), une seule mise en avant à la fois
// (uxSpot), animations longues réservées aux premières fois (uxSeen), réglage « Animations de l'interface » et
// « réduire les animations » de l'appareil toujours respectés.
// ======================================================================
const UXMO = '#app .mo > *, #app .pfm > .pfc, #app [style*="inset:0"] > .card';
const UX = { snap: null, mods: null, cash: null, S: null, last: null, n: 0 };
// Vrai si les animations sont permises (réglage du jeu + réglage de l'appareil).
function uxOn() {
  try {
    if (typeof ST != 'undefined' && ST.uxa === 0) return false; // Paramètres > Contrôles > Animations de l'interface
    return !matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    return false;
  }
}
// Compteur « déjà vu » (enregistré sur l'appareil) : uxSeen('promo') renvoie 0, 1, 2…
function uxSeen(k, peek) {
  let o = {};
  try {
    o = JSON.parse(localStorage.getItem('gmuxs') || '{}') || {};
  } catch (e) {}
  const n = o[k] || 0;
  if (!peek) {
    o[k] = n + 1;
    try {
      localStorage.setItem('gmuxs', JSON.stringify(o));
    } catch (e) {}
  }
  return n;
}
const uxEase = 'cubic-bezier(.2,.8,.2,1)',
  uxSpring = 'cubic-bezier(.2,1.35,.35,1)';
// Clés des fenêtres ouvertes (pour ne faire glisser que les nouvelles).
function uxModKeys() {
  const s = new Set();
  document.querySelectorAll(UXMO).forEach((e) => {
    const h = e.querySelector('h2, h3, b, .pfn');
    s.add((e.parentNode.className || '') + '|' + (h ? h.textContent.trim().slice(0, 40) : ''));
  });
  return s;
}
// AVANT le changement d'écran : photo des éléments suivis.
function uxPre() {
  UX.snap = null;
  if (!uxOn()) return;
  const m = new Map();
  document.querySelectorAll('#app [data-fk]').forEach((e) => {
    const k = e.dataset.fk;
    if (m.has(k)) return;
    const r = e.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200 || !r.width) return;
    m.set(k, { r, ic: e.dataset.ic });
  });
  document.querySelectorAll('#app [data-fo]').forEach((e) => m.set('fo:' + e.dataset.fo, 1));
  UX.snap = m;
  UX.mods = uxModKeys();
}
// APRÈS le changement d'écran : glissements, agrandissements, flous d'icônes, entrées.
function uxPost() {
  const sameGame = typeof S != 'undefined' && S && UX.S === S;
  if (UX.snap && uxOn()) {
    let n = 0;
    document.querySelectorAll('#app [data-fk]').forEach((e) => {
      const o = UX.snap.get(e.dataset.fk);
      if (!o || n > 90) return;
      const r = e.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      const dx = o.r.left - r.left,
        dy = o.r.top - r.top,
        sx = o.r.width / r.width,
        sy = o.r.height / r.height;
      // L'icône a changé : elle se transforme (flou) au lieu d'apparaître d'un coup.
      if (o.ic != null && e.dataset.ic != null && o.ic !== e.dataset.ic) {
        n++;
        e.animate(
          [
            { filter: 'blur(6px)', opacity: 0.25, transform: 'scale(.82)' },
            { filter: 'blur(0)', opacity: 1, transform: 'none' },
          ],
          { duration: 280, easing: uxEase },
        );
        return;
      }
      // Même élément, autre place ou autre taille : il glisse / grandit jusqu'à sa nouvelle forme.
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2 || Math.abs(sx - 1) > 0.04 || Math.abs(sy - 1) > 0.04) {
        if (Math.abs(dy) > innerHeight * 0.8) return;
        n++;
        e.animate(
          [
            { transformOrigin: 'top left', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` },
            { transformOrigin: 'top left', transform: 'none' },
          ],
          { duration: 420, easing: uxEase },
        );
      }
    });
    // Fiches qui naissent d'une ligne (joueur, mail) : elles grandissent depuis cette ligne.
    document.querySelectorAll('#app [data-fo]').forEach((e) => {
      const o = UX.snap.get(e.dataset.fo);
      if (!o || UX.snap.get('fo:' + e.dataset.fo)) return;
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) return;
      e.animate(
        [
          {
            transformOrigin: 'top left',
            transform: `translate(${o.r.left - r.left}px,${o.r.top - r.top}px) scale(${o.r.width / r.width},${o.r.height / r.height})`,
            opacity: 0.35,
          },
          { transformOrigin: 'top left', transform: 'none', opacity: 1 },
        ],
        { duration: 360, easing: uxEase },
      );
      e.dataset.fx = 1;
    });
    // Nouvelles fenêtres : elles glissent depuis le bas (une seule fois, pas à chaque clic).
    const now = uxModKeys();
    document.querySelectorAll(UXMO).forEach((e) => {
      if (e.dataset.fx) return;
      const h = e.querySelector('h2, h3, b, .pfn'),
        k = (e.parentNode.className || '') + '|' + (h ? h.textContent.trim().slice(0, 40) : '');
      if (UX.mods && UX.mods.has(k)) return;
      e.animate(
        [
          { transform: 'translateY(48px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 380, easing: uxSpring },
      );
    });
    UX.mods = now;
  }
  // Classement : en ouvrant le tableau après une journée, chaque club glisse de son ancienne place
  // vers la nouvelle (une seule fois par changement).
  uxRank();
  // Budget : le chiffre défile jusqu'au nouveau montant, avec +/− qui s'envole.
  if (sameGame && UX.cash != null && S.cash != UX.cash && !V.menu) uxCash(UX.cash, S.cash);
  UX.S = typeof S != 'undefined' ? S : null;
  UX.cash = UX.S ? S.cash : null;
  UX.snap = null;
}
// Fait défiler le budget affiché de a à b.
function uxCash(a, b) {
  const chip = document.querySelector('#app [data-fk="cash"]');
  if (!chip || !uxOn() || typeof money != 'function') return;
  const d = b - a,
    r = chip.getBoundingClientRect(),
    f = document.createElement('div');
  f.className = 'uxd ' + (d > 0 ? 'up' : 'dn');
  f.textContent = (d > 0 ? '+' : '−') + money(Math.abs(d));
  f.style.left = r.left + r.width / 2 + 'px';
  f.style.top = r.bottom + 'px';
  document.body.appendChild(f);
  f.animate(
    [
      { transform: 'translate(-50%,0) scale(.7)', opacity: 0 },
      { transform: 'translate(-50%,6px) scale(1.08)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,26px) scale(1)', opacity: 0 },
    ],
    { duration: 1300, easing: 'ease-out' },
  ).onfinish = () => f.remove();
  chip.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: uxSpring });
  const t0 = performance.now(),
    T = 650,
    tgt = money(b);
  const step = (t) => {
    const c = document.querySelector('#app [data-fk="cash"] .uxv');
    if (!c) return;
    const k = Math.min(1, (t - t0) / T),
      e = 1 - Math.pow(1 - k, 3);
    c.textContent = k >= 1 ? tgt : money(Math.round(a + d * e));
    if (k < 1 && UX.cash === b) requestAnimationFrame(step);
    else c.textContent = money(UX.cash != null ? UX.cash : b);
  };
  requestAnimationFrame(step);
}
// Dernier bouton touché (pour placer le retour « ça a marché » au bon endroit).
addEventListener(
  'pointerdown',
  (e) => {
    const b = e.target && e.target.closest && e.target.closest('button, [onclick], .ch');
    if (b) UX.last = { r: b.getBoundingClientRect(), t: Date.now() };
  },
  true,
);
// RETOUR D'ACTION : un ✓ qui éclate là où l'on a touché, et une vibration pour les actions importantes.
// k = nom de l'action (pour « déjà vu »), big = action importante (recrutement, achat…).
function uxOk(k, big) {
  try {
    const seen = uxSeen('ok:' + k),
      L = UX.last && Date.now() - UX.last.t < 4000 ? UX.last.r : null,
      c = document.querySelector('#app [data-fk="cash"]'),
      r = L || (c ? c.getBoundingClientRect() : { left: innerWidth / 2 - 20, top: innerHeight / 2 - 20, width: 40, height: 40 });
    if (big && navigator.vibrate && ST.snd !== -1) {
      try {
        navigator.vibrate(seen < 3 ? [14, 50, 24] : 12);
      } catch (e) {}
    }
    if (!uxOn()) return;
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2,
      o = document.createElement('div');
    o.className = 'uxok' + (big ? ' big' : '');
    o.innerHTML = '<i></i><b>✓</b>';
    o.style.left = x + 'px';
    o.style.top = y + 'px';
    document.body.appendChild(o);
    // Les premières fois : grand éclat ; ensuite (déjà vu 3 fois) : un ✓ court et discret.
    const long = big && seen < 3;
    o.querySelector('b').animate(
      [
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.18)', opacity: 1, offset: 0.35 },
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.7 },
        { transform: 'translate(-50%,-50%) scale(.9)', opacity: 0 },
      ],
      { duration: long ? 900 : 520, easing: 'ease-out' },
    ).onfinish = () => o.remove();
    if (long || big)
      o.querySelector('i').animate(
        [
          { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0.9 },
          { transform: 'translate(-50%,-50%) scale(' + (long ? 2.6 : 1.7) + ')', opacity: 0 },
        ],
        { duration: long ? 800 : 450, easing: 'ease-out' },
      );
    else o.querySelector('i').remove();
  } catch (e) {}
}
// UNE SEULE MISE EN AVANT : assombrit tout l'écran sauf l'élément (sélecteur), quelques instants.
function uxSpot(sel, ms) {
  try {
    const e = typeof sel == 'string' ? document.querySelector(sel) : sel;
    if (!e) return;
    const r = e.getBoundingClientRect();
    let s = document.getElementById('uxspot');
    if (!s) {
      s = document.createElement('div');
      s.id = 'uxspot';
      document.body.appendChild(s);
    }
    const p = 8;
    s.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + 2 * p}px;height:${r.height + 2 * p}px`;
    s.className = 'on';
    clearTimeout(s._t);
    s._t = setTimeout(() => (s.className = ''), ms || 1800);
    s.onclick = () => (s.className = '');
  } catch (e) {}
}
// REBOND EN BAS DE PAGE (ou de liste) : la page résiste un peu puis revient, au lieu de bloquer net.
// Sur iPhone / iPad, le navigateur le fait déjà : on ne double pas l'effet.
(function () {
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iOS) return;
  let y = 0,
    els = [],
    tm = 0,
    ty = null;
  // Zone qui défile sous le doigt / la souris (la page du jeu ou une liste), si elle défile vraiment.
  const tgt = (t) => {
    if (typeof V != 'undefined' && V.menu) return null;
    if (!t || !t.closest || !t.closest('#app .mn') || t.closest('select, input, textarea, iframe, .mo, .pfm')) return null;
    for (let x = t; x && x.id != 'app'; x = x.parentElement) {
      if (x.scrollHeight > x.clientHeight + 4) {
        const o = getComputedStyle(x).overflowY;
        if (o == 'auto' || o == 'scroll') return x;
      }
    }
    return null;
  };
  const kids = (c) => (c.matches('.mn') ? [c.querySelector(':scope > .ct')].filter(Boolean) : [...c.children].slice(0, 200));
  const set = (c, v) => {
    if (!els.length) els = kids(c);
    y = Math.max(-56, Math.min(0, v));
    els.forEach((k) => (k.style.transform = y ? `translateY(${y}px)` : ''));
  };
  const rel = () => {
    const L = els,
      v = y;
    els = [];
    y = 0;
    if (!v) return;
    L.forEach((k) => {
      k.style.transform = '';
      k.animate([{ transform: `translateY(${v}px)` }, { transform: 'none' }], { duration: 520, easing: uxSpring });
    });
  };
  addEventListener(
    'wheel',
    (e) => {
      if (!uxOn() || e.ctrlKey || e.deltaY <= 0) return;
      const c = tgt(e.target);
      if (!c || c.scrollTop + c.clientHeight < c.scrollHeight - 1) return;
      set(c, y - e.deltaY * 0.12 * (1 - Math.abs(y) / 60));
      clearTimeout(tm);
      tm = setTimeout(rel, 110);
    },
    { passive: true },
  );
  addEventListener(
    'touchstart',
    (e) => {
      ty = e.touches.length == 1 ? e.touches[0].clientY : null;
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (ty == null || !uxOn()) return;
      const c = tgt(e.target),
        dy = e.touches[0].clientY - ty;
      if (c && dy < 0 && c.scrollTop + c.clientHeight >= c.scrollHeight - 1) set(c, dy * 0.3);
    },
    { passive: true },
  );
  addEventListener('touchend', () => ((ty = null), rel()), { passive: true });
})();
// CHARGEMENT À LA DEMANDE de Galactik Cartes et des duels (1 Mo) : plus au démarrage du jeu.
// Ils sont préchargés en arrière-plan quelques secondes après l'ouverture, pour s'ouvrir sans attendre.
const UXL = {};
function uxLoad(k, cb) {
  const u = window.GFM_LAZY && window.GFM_LAZY[k];
  if (!u) return cb && cb();
  if (UXL[k] === 1) return cb && cb();
  (UXL[k] = UXL[k] || []).push && cb && UXL[k].push(cb);
  if (UXL[k].s) return;
  const s = document.createElement('script');
  s.src = u;
  UXL[k].s = 1;
  s.onload = s.onerror = () => {
    const L = UXL[k];
    UXL[k] = 1;
    L.forEach((f) => {
      try {
        f();
      } catch (e) {}
    });
  };
  document.head.appendChild(s);
}
setTimeout(() => {
  const go = () => {
    uxLoad('tcg');
    uxLoad('ar');
  };
  window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : go();
}, 3000);
// Branche le retour « ça a marché » sur les actions du jeu : si l'action a vraiment changé quelque
// chose (argent, effectif, stade, staff, mails traités…), le joueur le voit et le sent.
function uxSig() {
  try {
    const t = me();
    return [S.cash, t.sq.length, S.st, JSON.stringify(S.mer || 0), JSON.stringify(S.staff || 0), S.mail.filter((m) => m.r || m.a == null).length, JSON.stringify(S.sk || 0).length, (S.no || []).length, (S.lo || []).length, t.sq.reduce((a, p) => a + (p.ct || 0), 0)].join('|');
  } catch (e) {
    return '';
  }
}
let UXD = 0;
function uxWrap(name, big) {
  const f = window[name];
  if (typeof f != 'function' || f._ux) return;
  const w = function () {
    if (UXD || typeof S == 'undefined' || !S) return f.apply(this, arguments);
    UXD++;
    const a = uxSig();
    let r;
    try {
      r = f.apply(this, arguments);
    } finally {
      UXD--;
    }
    if (uxSig() !== a) uxOk(name, big);
    return r;
  };
  w._ux = 1;
  window[name] = w;
}
['upS', 'upM', 'ofSign', 'buyAt', 'negAccept', 'renew', 'borrow', 'lend', 'skBuy', 'acPromo', 'optBuy', 'ofSend'].forEach((n) => uxWrap(n, true));
['act', 'reply', 'fromRv', 'toRv'].forEach((n) => uxWrap(n, false));
// Sauvegarde manuelle : petit ✓ (action fréquente : discret).
(function () {
  const f = window.slotAct;
  if (typeof f != 'function') return;
  window.slotAct = function (k, i) {
    const r = f.apply(this, arguments);
    if (k == 's' && V.sc == null) uxOk('save', false);
    return r;
  };
})();
// Bouton principal bloqué par un mail à traiter : on met en avant UNE seule chose, le mail à traiter.
(function () {
  const f = window.cont2;
  if (typeof f != 'function') return;
  window.cont2 = function () {
    const rq = typeof mailReq == 'function' && S && !V.m ? mailReq().length : 0;
    const r = f.apply(this, arguments);
    if (rq) setTimeout(() => uxSpot('#app .mgate', 2000), 60);
    return r;
  };
})();

const UXRK = {};
function uxRank() {
  const T = [...document.querySelectorAll('#app table')].filter((t) => t.querySelector('tr[data-fk^="tm:"]'));
  T.forEach((t, ti) => {
    const R = [...t.querySelectorAll('tr[data-fk^="tm:"]')],
      key = ti + ':' + R.length + ':' + (typeof V != 'undefined' ? V.tab + (V.dvv || '') : ''),
      old = UXRK[key],
      now = {};
    R.forEach((r, i) => (now[r.dataset.fk] = i));
    UXRK[key] = now;
    if (!old || !uxOn()) return;
    const h = R.length > 1 ? R[1].getBoundingClientRect().top - R[0].getBoundingClientRect().top : 30;
    R.forEach((r, i) => {
      const o = old[r.dataset.fk];
      if (o == null || o == i || r.getAnimations().length) return;
      r.animate([{ transform: `translateY(${(o - i) * h}px)`, background: o > i ? '#3ddc8433' : '#ff5d6c33' }, { transform: 'none', background: 'transparent' }], {
        duration: 900,
        delay: 120,
        easing: uxEase,
        fill: 'backwards',
      });
    });
  });
}
