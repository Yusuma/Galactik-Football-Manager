// ======================================================================
// DÉFIS DE CLAMP : trois mini-jeux facultatifs de 30 secondes (onglet « Défis de Clamp »).
// Une tentative par défi et par semaine de jeu. Une médaille fait progresser le joueur choisi
// et compte pour les succès « Défis de Clamp » de la Galerie. Rien n'est imposé au joueur.
// ======================================================================
const DCG = {
  dr: { n: 'Slalom entre les plots', ic: '🏃', g: 0, d: 'Fais passer ton joueur entre les deux plots de chaque porte. Clavier : ← →. Souris ou doigt : glisse sur le terrain.', th: [15, 22, 28], u: 'portes' },
  ti: { n: 'Tirs cadrés', ic: '🎯', g: 0, d: 'Touche les cibles qui s’allument dans le but avant qu’elles disparaissent. Si le gardien est devant la cible, il arrête le tir.', th: [10, 16, 21], u: 'buts' },
  gk: { n: 'Réflexes du gardien', ic: '🧤', g: 1, d: 'Le tireur montre son côté au dernier moment : plonge à gauche, au centre ou à droite avant que le ballon arrive. Clavier : ← ↓ →. Souris ou doigt : touche la partie du but.', th: [12, 18, 23], u: 'arrêts' },
};
// Détails affichés sur chaque défi (texte en français et en anglais : ovT(fr, en), défini dans app.js).
const DCX = {
  dr: {
    how: ['Clavier : ← et →. Souris ou doigt : glisse sur le terrain, le joueur suit.', 'Keyboard: ← and →. Mouse or finger: slide on the pitch, the player follows.'],
    how2: ['Des portes de deux plots descendent vers ton joueur : passe entre les plots pour marquer 1 point. Toucher un plot ne retire pas de point, mais la porte est perdue et ton joueur est sonné un court instant.', 'Gates of two cones come down towards your player: go between the cones to score 1 point. Hitting a cone takes no point away, but the gate is lost and your player is stunned for a moment.'],
    hard: ['Les portes arrivent de plus en plus vite et se resserrent au fil des 30 secondes.', 'Gates come faster and get narrower over the 30 seconds.'],
    tip: ['« Regarde la porte suivante, pas celle que tu passes : c’est là que se gagne le slalom. »', '“Look at the next gate, not the one you are passing: that is where the slalom is won.”'],
  },
  ti: {
    how: ['Souris ou doigt : touche la cible pour tirer dessus.', 'Mouse or finger: touch the target to shoot at it.'],
    how2: ['Des cibles s’allument dans le but et restent visibles un court instant. Chaque cible touchée = 1 but, sauf si le gardien est placé devant : il arrête le tir.', 'Targets light up in the goal and stay visible for a moment. Each target hit = 1 goal, unless the keeper stands in front of it: he saves the shot.'],
    hard: ['Plus tu marques, moins les cibles restent allumées ; elles apparaissent aussi de plus en plus souvent.', 'The more you score, the shorter the targets stay lit; they also appear more and more often.'],
    tip: ['« Ne tire pas au moment où il plonge vers la cible : attends qu’il reparte de l’autre côté. »', '“Don’t shoot as he dives towards the target: wait for him to head the other way.”'],
  },
  gk: {
    how: ['Clavier : ← (gauche), ↓ (centre), → (droite). Souris ou doigt : touche la partie du but.', 'Keyboard: ← (left), ↓ (centre), → (right). Mouse or finger: touch that part of the goal.'],
    how2: ['Le tireur montre son côté au dernier moment : plonge du bon côté avant que le ballon arrive. Chaque bon plongeon = 1 arrêt.', 'The shooter shows his side at the last moment: dive the right way before the ball arrives. Each right dive = 1 save.'],
    hard: ['Les tirs s’enchaînent de plus en plus vite.', 'Shots come one after another, faster and faster.'],
    tip: ['« Ne devine pas : attends qu’il montre son côté, puis plonge tout de suite. »', '“Don’t guess: wait until he shows his side, then dive straight away.”'],
  },
};
const DCM = ['Bronze', 'Argent', 'Or'],
  DCMC = ['#c98a4b', '#c9d1dd', '#ffd23f'],
  // Récompense par médaille : [progression vers le niveau suivant (%), moral]
  DCR = [
    [8, 3],
    [15, 5],
    [25, 8],
  ];
// Succès des défis (affichés dans la Galerie).
const DCA = {
  dc_first: ['Premier défi', 'Réussir un défi de Clamp (médaille de bronze ou mieux).'],
  dc_all: ['Polyvalent', 'Réussir les trois défis au moins une fois.'],
  dc_dr: ['Slalom parfait', 'Décrocher l’or au slalom entre les plots.'],
  dc_ti: ['Sniper', 'Décrocher l’or aux tirs cadrés.'],
  dc_gk: ['Mur infranchissable', 'Décrocher l’or aux réflexes du gardien.'],
  dc_week: ['Semaine parfaite', 'Décrocher l’or aux trois défis la même semaine.'],
  dc_10: ['Habitué de l’atelier', 'Réussir 10 défis.'],
  dc_25: ['Élève modèle', 'Réussir 25 défis.'],
  dc_50: ['Disciple de Clamp', 'Réussir 50 défis.'],
  dc_leg: ['Score légendaire', 'Dépasser de 5 points le seuil de l’or dans un défi.'],
};
// État des défis dans la sauvegarde (remis à zéro chaque semaine de jeu).
function dcS() {
  const w = Math.floor((S.day || 0) / 7);
  if (!S.dc) S.dc = { w, done: {}, best: {}, tot: 0, ok: {}, a: {} };
  if (S.dc.w != w) {
    S.dc.w = w;
    S.dc.done = {};
  }
  return S.dc;
}
const dcPl = (k) => me().sq.filter((p) => p && !p.inj && (DCG[k].g ? p.p == 'GK' : p.p != 'GK')).sort((a, b) => b.o - a.o);
function dcUnlock(id) {
  const D = dcS();
  if (D.a[id]) return;
  D.a[id] = S.day || 1;
  try {
    ntf({ i: 'star', l: 'Succès débloqué', t: DCA[id][0], s: 'Défis de Clamp · Galerie', tp: 'k', go: 'gal' });
  } catch (e) {}
  mail('🏆 Succès : ' + DCA[id][0], DCA[id][1] + ' Retrouvez-le dans la Galerie, section « Défis de Clamp ».');
}
// ---------- Vue de l'onglet ----------
function dcView() {
  const D = dcS(),
    G = V.dcg,
    left = 7 - ((S.day || 0) % 7);
  let h = `<div class="dcw"><h1>Défis de Clamp</h1><div class="mu" style="margin-bottom:8px">Facultatif : chaque semaine, Clamp te propose trois défis de 30 secondes, à faire quand tu veux. Une tentative par défi et par semaine. Une médaille fait progresser le joueur choisi et rapporte des succès dans la Galerie. Nouveaux défis dans ${left} jour${left > 1 ? 's' : ''}. ${hp('dc')}</div>`;
  if (G) {
    const c = DCG[G.k],
      p = me().sq.find((x) => x.n == G.p);
    h += `<div class="card dcp"><div class="ctl" style="justify-content:space-between"><b>${c.ic} ${c.n}</b><span class="mu">${p ? p.n : ''}</span></div><div class="mu" style="margin:4px 0 8px">${c.d}</div><div class="dcv"><canvas id="dcc" width="640" height="360" onpointerdown="dcPtr(event,1)" onpointermove="dcPtr(event,0)" onpointerup="dcPtrUp()" onpointerleave="dcPtrUp()"></canvas></div>`;
    if (G.st == 'end') {
      const m = G.m;
      h += `<div class="dcres"><div class="dcmed" style="--mc:${m >= 0 ? DCMC[m] : '#888'}">${m >= 0 ? 'Médaille ' + DCM[m].toLowerCase() : 'Pas de médaille'}</div><div><b>${G.sc}</b> ${c.u} · bronze ${c.th[0]}, argent ${c.th[1]}, or ${c.th[2]}</div><div class="mu">${G.rw || ''}</div><button class="p" onclick="dcBack()">Retour aux défis</button></div>`;
    }
    h += `</div></div>`;
    return h;
  }
  // Les défis les uns sous les autres, en grandes cartes : règles, difficulté, médailles et ce qu'elles
  // rapportent, conseil de Clamp, record, puis le choix du joueur et le lancement.
  h += `<div class="dcg dcl">`;
  for (const k of Object.keys(DCG)) {
    const c = DCG[k],
      x = DCX[k],
      dn = D.done[k],
      L = dcPl(k),
      sel = V.dcp && V.dcp[k] && L.some((p) => p.n == V.dcp[k]) ? V.dcp[k] : L[0] && L[0].n,
      T = (a) => ovT(a[0], a[1]);
    h += `<div class="card dcc"><div class="dcl1"><div class="dci">${c.ic}</div><div class="dcl2"><b class="dcn">${c.n}</b><span class="mu">${ovT('30 secondes · ', '30 seconds · ')}${c.g ? ovT('pour un gardien', 'for a goalkeeper') : ovT('pour un joueur de champ', 'for an outfield player')} · ${ovT('score en', 'score in')} ${c.u}</span></div>${
      dn != null ? `<div class="dcdone" style="--mc:${dn >= 0 ? DCMC[dn] : '#888'}">${ovT('Cette semaine : ', 'This week: ')}${dn >= 0 ? (LANG() == 'en' ? DCM[dn] + ' medal' : 'médaille ' + DCM[dn].toLowerCase()) : ovT('pas de médaille', 'no medal')}</div>` : ''
    }</div>`;
    h += `<div class="dcl3"><div class="dcb"><small>${ovT('Le défi', 'The challenge')}</small><p>${T(x.how2)}</p><p class="mu">${T(x.hard)}</p></div><div class="dcb"><small>${ovT('Commandes', 'Controls')}</small><p>${T(x.how)}</p><small>${ovT('Le conseil de Clamp', 'Clamp’s tip')}</small><p class="dctip">${T(x.tip)}</p></div><div class="dcb"><small>${ovT('Médailles et récompenses', 'Medals and rewards')}</small>${DCM.map(
      (m, i) => `<div class="dcmr" style="--mc:${DCMC[i]}"><span>${m}</span><b>${c.th[i]} ${c.u}</b><em>+${DCR[i][0]} % ${ovT('de progression', 'progress')} · +${DCR[i][1]} ${ovT('moral', 'morale')}</em></div>`,
    ).join('')}<div class="mu" style="margin-top:4px">${ovT('Record : ', 'Best: ')}<b>${D.best[k] ?? '—'}</b> ${c.u}</div></div></div>`;
    if (dn != null) h += `<div class="mu dcl4">${ovT('Déjà joué cette semaine : nouveau défi dans ', 'Already played this week: new challenge in ')}${left} ${ovT('jour', 'day')}${left > 1 ? 's' : ''}.</div>`;
    else if (!L.length) h += `<div class="mu dcl4">${c.g ? ovT('Aucun gardien disponible (blessé ou absent).', 'No goalkeeper available (injured or missing).') : ovT('Aucun joueur de champ disponible.', 'No outfield player available.')}</div>`;
    else
      h += `<div class="dcl4"><label class="mu">${ovT('Joueur qui reçoit la récompense : ', 'Player who gets the reward: ')}<select onchange="(V.dcp=V.dcp||{})['${k}']=this.value">${L.map((p) => `<option value="${mkEsc(p.n)}" ${p.n == sel ? 'selected' : ''}>${p.n} (${p.o})</option>`).join('')}</select></label><button class="p" onclick="dcStart('${k}',this.previousElementSibling.querySelector('select').value)">${ovT('Lancer le défi', 'Start the challenge')}</button></div>`;
    h += `</div>`;
  }
  const n = Object.keys(DCA).filter((x) => D.a[x]).length;
  h += `</div><div class="mu" style="margin-top:8px">Défis réussis : <b>${D.tot}</b> · succès : <b>${n} / ${Object.keys(DCA).length}</b> (<a href="#" onclick="go2('gal');setTimeout(()=>gsJump('${gsId('Défis de Clamp')}'),60);return false">voir dans la Galerie</a>)</div></div>`;
  return h;
}
// ---------- Moteur des mini-jeux ----------
const DCK = new Set();
addEventListener('keydown', (e) => {
  if (!V || !V.dcg || V.dcg.st != 'play' || V.tab != 'dc') return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'KeyA', 'KeyD', 'KeyS', 'KeyQ'].includes(e.code)) {
    e.preventDefault();
    if (!DCK.has(e.code) && V.dcg.k == 'gk') dcGkIn({ ArrowLeft: 0, KeyA: 0, KeyQ: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 1, ArrowRight: 2, KeyD: 2 }[e.code]);
    DCK.add(e.code);
  }
});
addEventListener('keyup', (e) => DCK.delete(e.code));
function dcStart(k, pn) {
  const D = dcS();
  if (D.done[k] != null || V.dcg) return;
  V.dcg = { k, p: pn, st: 'count', t: 0, sc: 0, miss: 0, last: performance.now(), px: 320, pt: null, o: [], fx: [], sp: 0, stun: 0, kx: 320, sh: null, cd: 0.8, inp: null };
  render();
  requestAnimationFrame(dcLoop);
}
function dcBack() {
  V.dcg = null;
  render();
}
function dcPtr(e, down) {
  const G = V.dcg,
    c = e.currentTarget;
  if (!G || G.st != 'play') return;
  const r = c.getBoundingClientRect(),
    x = ((e.clientX - r.left) / r.width) * 640,
    y = ((e.clientY - r.top) / r.height) * 360;
  if (G.k == 'dr') {
    if (down || G.pt != null) G.pt = x;
  } else if (G.k == 'ti' && down) dcShot(x, y);
  else if (G.k == 'gk' && down) dcGkIn(x < 213 ? 0 : x < 427 ? 1 : 2);
}
function dcPtrUp() {
  if (V.dcg) V.dcg.pt = null;
}
function dcFx(G, x, y, txt, col) {
  G.fx.push({ x, y, txt, col, l: 0.8 });
}
// Tir aux cibles : touché si la cible est visée et que le gardien n'est pas devant.
function dcShot(x, y) {
  const G = V.dcg,
    T = G.o.find((o) => Math.hypot(o.x - x, o.y - y) < o.r + 8);
  if (!T) return;
  G.o.splice(G.o.indexOf(T), 1);
  if (Math.abs(T.x - G.kx) < 42 && T.y > 120) {
    G.miss++;
    dcFx(G, T.x, T.y, 'Arrêté !', '#ffb347');
  } else {
    G.sc++;
    dcFx(G, T.x, T.y, 'But !', '#6fe0a2');
  }
}
// Réflexes : le plongeon choisi pour le tir en cours.
function dcGkIn(col) {
  const G = V.dcg;
  if (!G || G.k != 'gk' || G.st != 'play' || !G.sh || G.sh.ph == 'wait' || G.sh.in != null) return;
  G.sh.in = col;
}
function dcLoop(now) {
  const G = V.dcg;
  if (!G) return;
  const dt = Math.min(0.05, (now - G.last) / 1000);
  G.last = now;
  // Pause si l'onglet n'est plus affiché (le défi reprend au retour).
  if (V.tab != 'dc' || V.menu) return requestAnimationFrame(dcLoop);
  if (G.st == 'count') {
    G.t += dt;
    if (G.t >= 2.4) {
      G.st = 'play';
      G.t = 0;
    }
  } else if (G.st == 'play') {
    G.t += dt;
    dcStep(G, dt);
    if (G.t >= 30) return dcEnd(G);
  }
  for (const f of G.fx) {
    f.l -= dt;
    f.y -= 30 * dt;
  }
  G.fx = G.fx.filter((f) => f.l > 0);
  dcDraw(G);
  if (G.st != 'end') requestAnimationFrame(dcLoop);
}
function dcStep(G, dt) {
  if (G.k == 'dr') {
    const sp = 150 + G.t * 4;
    if (G.stun > 0) G.stun -= dt;
    else {
      let v = 0;
      if (DCK.has('ArrowLeft') || DCK.has('KeyA') || DCK.has('KeyQ')) v -= 1;
      if (DCK.has('ArrowRight') || DCK.has('KeyD')) v += 1;
      if (v) G.px += v * 380 * dt;
      else if (G.pt != null) G.px += Math.max(-520 * dt, Math.min(520 * dt, G.pt - G.px));
      G.px = Math.max(40, Math.min(600, G.px));
    }
    G.sp -= dt;
    if (G.sp <= 0) {
      G.sp = 0.85;
      const gw = Math.max(70, 120 - G.t * 1.6);
      G.o.push({ y: -20, gx: 90 + Math.random() * 460, gw, done: 0 });
    }
    for (const o of G.o) {
      const y0 = o.y;
      o.y += sp * dt;
      if (!o.done && y0 < 300 && o.y >= 300) {
        o.done = 1;
        if (Math.abs(G.px - o.gx) < o.gw / 2 - 13) {
          G.sc++;
          dcFx(G, G.px, 280, '+1', '#6fe0a2');
        } else {
          G.miss++;
          G.stun = 0.35;
          dcFx(G, G.px, 280, 'Plot !', '#ff8e92');
        }
      }
    }
    G.o = G.o.filter((o) => o.y < 400);
  } else if (G.k == 'ti') {
    G.kx = 320 + Math.sin(G.t * 1.7 + Math.sin(G.t * 0.6) * 1.5) * 165;
    G.sp -= dt;
    if (G.sp <= 0) {
      if (G.o.length < 2) G.o.push({ x: 150 + Math.random() * 340, y: 95 + Math.random() * 140, r: 22, l: Math.max(0.75, 1.5 - G.sc * 0.035) });
      G.sp = Math.max(0.7, 1 - G.t * 0.01);
    }
    for (const o of G.o) o.l -= dt;
    const gone = G.o.filter((o) => o.l <= 0);
    gone.forEach(() => G.miss++);
    G.o = G.o.filter((o) => o.l > 0);
  } else if (G.k == 'gk') {
    if (!G.sh) {
      G.cd -= dt;
      if (G.cd <= 0) {
        const lv = Math.min(1, G.t / 30);
        G.sh = { col: (Math.random() * 3) | 0, hi: Math.random() < 0.4, ph: 'wait', t: 0, w: 0.35 + Math.random() * 0.3, wn: 0.5 - lv * 0.15, tr: 0.62 - lv * 0.17, in: null };
      }
    } else {
      const s = G.sh;
      s.t += dt;
      if (s.ph == 'wait' && s.t >= s.w) {
        s.ph = 'warn';
        s.t = 0;
      } else if (s.ph == 'warn' && s.t >= s.wn) {
        s.ph = 'fly';
        s.t = 0;
      } else if (s.ph == 'fly' && s.t >= s.tr) {
        if (s.in === s.col) {
          G.sc++;
          dcFx(G, 170 + s.col * 150, 150, 'Arrêt !', '#6fe0a2');
        } else {
          G.miss++;
          dcFx(G, 170 + s.col * 150, 150, 'But…', '#ff8e92');
        }
        G.sh = null;
        G.cd = Math.max(0.25, 0.5 - G.t * 0.006);
      }
    }
  }
}
function dcEnd(G) {
  const c = DCG[G.k],
    D = dcS(),
    m = G.sc >= c.th[2] ? 2 : G.sc >= c.th[1] ? 1 : G.sc >= c.th[0] ? 0 : -1;
  G.st = 'end';
  G.m = m;
  D.done[G.k] = m;
  D.best[G.k] = Math.max(D.best[G.k] || 0, G.sc);
  const p = me().sq.find((x) => x.n == G.p);
  if (m >= 0) {
    D.tot++;
    D.ok[G.k] = 1;
    if (p) {
      const [xp, mo] = DCR[m],
        cap = typeof ptCap == 'function' && p.o >= ptCap(p);
      if (!cap) p.xp = (p.xp || 0) + xp;
      p.mo = Math.min(100, (p.mo ?? 60) + mo);
      G.rw = `${p.n} : ${cap ? 'potentiel déjà atteint' : 'progression +' + xp + ' % vers le prochain niveau'}, moral +${mo}.`;
    }
    dcUnlock('dc_first');
    if (D.ok.dr && D.ok.ti && D.ok.gk) dcUnlock('dc_all');
    if (m == 2) dcUnlock('dc_' + G.k);
    if (['dr', 'ti', 'gk'].every((k) => D.done[k] === 2)) dcUnlock('dc_week');
    if (D.tot >= 10) dcUnlock('dc_10');
    if (D.tot >= 25) dcUnlock('dc_25');
    if (D.tot >= 50) dcUnlock('dc_50');
    if (G.sc >= c.th[2] + 5) dcUnlock('dc_leg');
  } else G.rw = 'Pas de médaille cette fois : réessaie la semaine prochaine.';
  dcDraw(G);
  save();
  render();
  setTimeout(() => V.dcg && dcDraw(V.dcg), 30);
}
// ---------- Dessin ----------
function dcDraw(G) {
  const cv = document.getElementById('dcc');
  if (!cv) return;
  const c = cv.getContext('2d'),
    kit = kitOf(me()),
    W = 640,
    H = 360;
  c.clearRect(0, 0, W, H);
  // terrain
  const sc = G.k == 'dr' ? (G.t * (150 + G.t * 2)) % 60 : 0;
  for (let y = -60; y < H + 60; y += 60) {
    c.fillStyle = ((y / 60) | 0) % 2 ? '#1d6b3a' : '#21773f';
    c.fillRect(0, y + sc, W, 60);
  }
  if (G.k == 'dr') {
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 3;
    c.strokeRect(20, -10, W - 40, H + 20);
    for (const o of G.o) {
      for (const s of [-1, 1]) {
        const x = o.gx + (s * o.gw) / 2;
        c.fillStyle = '#ff7a1a';
        c.beginPath();
        c.moveTo(x, o.y - 14);
        c.lineTo(x - 9, o.y + 8);
        c.lineTo(x + 9, o.y + 8);
        c.closePath();
        c.fill();
        c.fillStyle = '#fff';
        c.fillRect(x - 6, o.y - 3, 12, 3);
      }
    }
    // joueur
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.beginPath();
    c.ellipse(G.px + 3, 306, 15, 9, 0, 0, 7);
    c.fill();
    c.fillStyle = G.stun > 0 ? '#ff8e92' : kit.a;
    c.beginPath();
    c.arc(G.px, 300, 15, 0, 7);
    c.fill();
    c.strokeStyle = kit.b;
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(G.px, 278, 6, 0, 7);
    c.fill();
  } else {
    // but
    c.fillStyle = 'rgba(10,14,28,.5)';
    c.fillRect(110, 70, 420, 190);
    c.strokeStyle = 'rgba(255,255,255,.12)';
    c.lineWidth = 1;
    for (let x = 110; x <= 530; x += 14) {
      c.beginPath();
      c.moveTo(x, 70);
      c.lineTo(x, 260);
      c.stroke();
    }
    for (let y = 70; y <= 260; y += 14) {
      c.beginPath();
      c.moveTo(110, y);
      c.lineTo(530, y);
      c.stroke();
    }
    c.strokeStyle = '#f2f4f8';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(110, 262);
    c.lineTo(110, 70);
    c.lineTo(530, 70);
    c.lineTo(530, 262);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fillRect(40, 262, 560, 3);
    if (G.k == 'ti') {
      for (const o of G.o) {
        const a = Math.min(1, o.l * 2);
        c.globalAlpha = a;
        c.fillStyle = '#ffd23f';
        c.beginPath();
        c.arc(o.x, o.y, o.r, 0, 7);
        c.fill();
        c.fillStyle = '#e5484d';
        c.beginPath();
        c.arc(o.x, o.y, o.r * 0.62, 0, 7);
        c.fill();
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(o.x, o.y, o.r * 0.28, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }
      dcKeeper(c, G.kx, 0, '#3b8fe8');
    } else {
      const s = G.sh,
        col = s && s.in != null ? s.in : 1,
        kx = 120 + col * 200 + (col == 1 ? 0 : 0);
      dcKeeper(c, s && s.in != null ? [170, 320, 470][col] : 320, s && s.in != null && col != 1 ? (col == 0 ? -1 : 1) : 0, kit.a);
      // tireur et ballon
      const bx0 = 320,
        by0 = 335;
      c.fillStyle = '#e5484d';
      c.beginPath();
      c.arc(320, 352, 13, 0, 7);
      c.fill();
      if (s) {
        if (s.ph == 'warn') {
          c.strokeStyle = `rgba(255,210,63,${0.4 + 0.6 * Math.abs(Math.sin(s.t * 20))})`;
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(bx0, by0);
          c.lineTo(170 + s.col * 150, s.hi ? 110 : 210);
          c.stroke();
        }
        const k = s.ph == 'fly' ? Math.min(1, s.t / s.tr) : 0,
          tx = 170 + s.col * 150,
          ty = s.hi ? 110 : 210;
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(bx0 + (tx - bx0) * k, by0 + (ty - by0) * k, 9 + 3 * k, 0, 7);
        c.fill();
      }
    }
  }
  // effets
  for (const f of G.fx) {
    c.globalAlpha = Math.min(1, f.l * 2);
    c.fillStyle = f.col;
    c.font = '800 22px Inter,system-ui,sans-serif';
    c.textAlign = 'center';
    c.fillText(f.txt, f.x, f.y);
    c.globalAlpha = 1;
  }
  // bandeau : score, temps, paliers
  const th = DCG[G.k].th;
  c.fillStyle = 'rgba(8,10,24,.7)';
  c.fillRect(0, 0, W, 34);
  c.font = '800 16px Inter,system-ui,sans-serif';
  c.textAlign = 'left';
  c.fillStyle = '#fff';
  c.fillText(`${G.sc} ${DCG[G.k].u}`, 12, 23);
  c.textAlign = 'right';
  c.fillText(G.st == 'play' ? Math.max(0, 30 - G.t).toFixed(1) + ' s' : G.st == 'end' ? 'Terminé' : '30.0 s', W - 12, 23);
  c.textAlign = 'center';
  th.forEach((v, i) => {
    c.fillStyle = G.sc >= v ? DCMC[i] : 'rgba(255,255,255,.35)';
    c.fillText(`${DCM[i][0]} ${v}`, 250 + i * 70, 23);
  });
  if (G.st == 'count') {
    c.fillStyle = 'rgba(0,0,0,.45)';
    c.fillRect(0, 34, W, H - 34);
    c.fillStyle = '#ffd23f';
    c.font = '900 72px Inter,system-ui,sans-serif';
    c.fillText(String(Math.max(1, 3 - Math.floor(G.t / 0.8))), W / 2, H / 2 + 26);
  }
}
function dcKeeper(c, x, lean, col) {
  c.save();
  c.translate(x, 205);
  c.rotate(lean * 0.6);
  c.fillStyle = col;
  c.fillRect(-22, -40, 44, 62);
  c.fillStyle = '#f0c9a0';
  c.beginPath();
  c.arc(0, -52, 12, 0, 7);
  c.fill();
  c.fillStyle = '#ffd23f';
  c.beginPath();
  c.arc(-30, -30, 9, 0, 7);
  c.arc(30, -30, 9, 0, 7);
  c.fill();
  c.restore();
}
// ---------- Galerie ----------
function dcGalStat() {
  const D = dcS(),
    n = Object.keys(DCA).filter((x) => D.a[x]).length;
  return `<div ${gsGo('Défis de Clamp')}><b>${n} / ${Object.keys(DCA).length}</b>défis de Clamp</div>`;
}
function dcGal(tile, okl, sec) {
  const D = dcS(),
    K = Object.keys(DCA),
    n = K.filter((x) => D.a[x]).length;
  return sec(
    'Défis de Clamp',
    `${n} / ${K.length}`,
    K.map((k) => tile(D.a[k], '🎯', DCA[k][0], DCA[k][1], D.a[k] ? okl('Obtenu') : '')).join(''),
    `<div class="mu" style="margin:2px 0 8px">Les défis se jouent dans l’onglet « Défis de Clamp » : ${D.tot} réussi${D.tot > 1 ? 's' : ''} jusqu’ici.</div>`,
  );
}
