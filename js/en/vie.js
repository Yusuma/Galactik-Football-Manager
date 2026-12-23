// ======================================================================
// LA VIE DU CLUB : la une d'Arcadia News (chaque semaine, un jour sans match, via l'agenda)
// et la vie du vestiaire (dialogues à arbitrer avant certains matchs, binômes et rivalités).
// ======================================================================

// ---------- 1. La une d'Arcadia News ----------
// Rédige l'édition de la semaine (appelée par l'agenda, dans le monde « Ligue »).
function npIssue() {
  const t = me(),
    L = calList().filter((e) => e.c == 'L' && e.played && e.my != null),
    last = L[L.length - 1];
  if (!last) return;
  const o = last.opp.name,
    df = last.my - last.op,
    pick = (a) => a[(Math.random() * a.length) | 0];
  const h =
    df >= 3
      ? pick([`${t.name} crushes ${o}`, `Masterclass from ${t.name} against ${o}`, `${o} swept aside by ${t.name}`])
      : df > 0
        ? pick([`${t.name} wins against ${o}`, `Precious win for ${t.name} against ${o}`, `${t.name} brings down ${o}`])
        : df == 0
          ? pick([`${t.name} and ${o} cancel each other out`, `Draw between ${t.name} and ${o}`, `${t.name} and ${o} cancel each other out`])
          : df <= -3
            ? pick([`Dark night for ${t.name} against ${o}`, `${t.name} sinks against ${o}`, `${o} thrashes ${t.name}`])
            : pick([`${t.name} stumbles against ${o}`, `${o} topples ${t.name}`, `Setback for ${t.name} against ${o}`]);
  // Joueur de la semaine : meilleure note du dernier match dans votre équipe.
  const pw = t.sq
    .filter((p) => p && p.rp && p.rp.length)
    .map((p) => [p, p.rp[p.rp.length - 1]])
    .sort((a, b) => b[1] - a[1])[0];
  // Classement de la division du club (Ligue) : les 5 premiers, et votre club s'il n'y est pas.
  const rk = S.teams
      .filter((x) => S.ctx == 'C' || (!x.nat && dvOf(x) == dvOf(t)))
      .sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf),
    tb = rk.slice(0, 5).map((x) => [rk.indexOf(x) + 1, x.name, x.pts, x === t]);
  if (!tb.some((r) => r[3])) tb.push([rk.indexOf(t) + 1, t.name, t.pts, true]);
  // Rumeur : un joueur en vue dans un autre club (jamais un contenu caché).
  const cands = [];
  S.teams.forEach((x) => {
    if (x === t || x.nat || x.name == MKD.n) return;
    (x.sq || []).forEach((p) => p && p.o >= 74 && p.n != MKD.b && cands.push([p, x]));
  });
  let rum = '';
  if (cands.length) {
    const [p, x] = pick(cands);
    rum = pick([
      `According to our information, ${p.n} (${x.name}) is said to be closely watched by several League clubs.`,
      `Tense atmosphere at ${x.name} : ${p.n} reportedly didn't enjoy his last spell on the bench.`,
      `${p.n} (${x.name}) is said to have turned down a contract extension. The transfer window could get busy.`,
    ]);
  }
  // Contenu caché : rumeur mystérieuse une fois la série de mails terminée (ratée ou réussie).
  const qr = npQ(pick);
  if (qr) rum = qr;
  // En bref : le plus large score de la journée chez les autres clubs.
  let brf = '';
  const H = (S.hist || [])[last.k] || [],
    oth = H.filter((r) => r[0] != S.t && r[1] != S.t).sort((a, b) => Math.abs(b[2] - b[3]) - Math.abs(a[2] - a[3]))[0];
  if (oth) brf = `Score of the matchday: ${S.teams[oth[0]].name} ${oth[2]}-${oth[3]} ${S.teams[oth[1]].name}.`;
  S.np = S.np || [];
  const no = (S.npN = (S.npN || 0) + 1);
  S.np.push({ no, d: S.day, h, dvn: S.ctx == 'C' ? '' : dvName(dvOf(t)), sub: `Final score ${last.my}-${last.op} · ${last.h ? 'at home' : 'away'} · matchday ${last.k + 1}`, pw: pw ? { n: pw[0].n, r: pw[1], p: pw[0].p } : null, tb, rum, brf });
  if (S.np.length > 12) S.np.shift();
  mail('Arcadia News: this week\'s edition', `The new edition of Arcadia News is out. On the front page: “${h}”.

Tap “Read the paper” to browse it.`);
  if (S.mail[0] && /^Arcadia News: this week/.test(S.mail[0].t)) S.mail[0].np = no;
}
// Contenu caché : pas de nom, pas de détail, juste un murmure.
function npQ(pick) {
  try {
    if (!S.q || S.q.s != 'x') return '';
    const k = S.q.w || (S.q.w !== 0 && NBU() && S.q.t < 3) ? 'w' : 'f';
    S.qn = S.qn || {};
    if (S.qn[k] && Math.random() > 0.08) return '';
    S.qn[k] = 1;
    return pick(
      k == 'f'
        ? [
            'Several League clubs are said to have received unsigned mails in recent weeks. A mysterious sender reportedly asks them to meet strange conditions to be invited to a competition nobody wants to talk about. Our sources stop there.',
            'A persistent rumour in the corridors of the League: a stranger is said to be sounding out clubs by mail with curious instructions. Those who don\'t obey reportedly never hear from him again.',
            'An anonymous correspondent is said to be looking for clubs ready to do anything to join a clandestine competition. Nobody would tell us more.',
          ]
        : [
            'Word has it that a League club has met all the conditions of a mysterious correspondent, and earned its place in an underground competition whose name nobody knows.',
            'Witnesses speak of night-time meetings, far from the official stadiums, reserved for those who knew how to obey a strange messenger. Arcadia News has been unable to confirm anything.',
            'A mysterious sender is said to keep writing to clubs. One of them reportedly accepted all his conditions. Which one? The silence is total.',
          ],
    );
  } catch (e) {
    return '';
  }
}
function npOpen(no) {
  V.np = no;
  render();
}
// Le journal, en pleine page.
function npBox() {
  if (!V.np || !S || !S.np) return '';
  const I = S.np.find((x) => x.no == V.np);
  if (!I) return '';
  const p = I.pw && me().sq.find((x) => x.n == I.pw.n);
  return `<div class="mo npm" onclick="if(event.target===this){V.np=0;render()}"><div class="npp"><div class="nph"><span>Edition no. ${I.no}</span><b>ARCADIA NEWS</b><span>${fmtDay(I.d)}</span></div>
<h2 class="npt">${I.h}</h2><div class="nps">${I.sub}</div>
<div class="npc"><div><h3>Player of the week</h3>${p ? `<div class="npj">${pc(p, '', '')}</div>` : ''}${I.pw ? `<p><b>${I.pw.n}</b> was the best of his side, with a rating of <b>${String(I.pw.r).replace('.', ',')}</b>.</p>` : '<p>No player of the week this time.</p>'}</div>
<div><h3>The table</h3>${I.dvn ? `<div class="npdv">${I.dvn}</div>` : ''}<table class="npk">${I.tb.map((r) => `<tr class="${r[3] ? 'me' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]} pts</td></tr>`).join('')}</table>${I.rum ? `<h3>The rumour</h3><p>${I.rum}</p>` : ''}${I.brf ? `<h3>In brief</h3><p>${I.brf}</p>` : ''}</div></div>
<div class="ctl" style="justify-content:center;margin-top:10px"><button class="p" onclick="V.np=0;render()">Close the paper</button></div></div></div>`;
}

// ---------- 2. La vie du vestiaire ----------
// Relations entre joueurs : de -3 (rivalité) à +3 (binôme). Clé = les deux noms triés.
const vesKey = (a, b) => [a.n, b.n].sort().join('|');
const vesRel = (a, b) => (S.rel || {})[vesKey(a, b)] || 0;
function vesAdd(a, b, v) {
  S.rel = S.rel || {};
  const k = vesKey(a, b);
  S.rel[k] = Math.max(-3, Math.min(3, (S.rel[k] || 0) + v));
}
const vesMo = (p, v) => p && (p.mo = Math.max(0, Math.min(100, (p.mo ?? 60) + v)));
const vesXI = (t) => t.lu.map((i) => t.sq[i]).filter(Boolean);
// Bonus ou malus du vestiaire pour votre équipe pendant le match : décision du jour, binômes et rivalités du onze.
function vesMul(M, sh) {
  try {
    const i = M.t.indexOf(me());
    if (i < 0) return;
    const X = vesXI(M.t[i]);
    let f = M.vb || 0;
    for (let a = 0; a < X.length; a++)
      for (let b = a + 1; b < X.length; b++) {
        const r = vesRel(X[a], X[b]);
        if (r >= 2) f += 0.02;
        else if (r <= -2) f -= 0.02;
      }
    f = Math.max(-0.06, Math.min(0.06, f));
    if (f) {
      sh[i].mid *= 1 + f;
      sh[i].a *= 1 + f;
      sh[i].d *= 1 + f;
    }
  } catch (e) {}
}
// Scènes possibles : chacune choisit ses joueurs et propose 2 ou 3 réponses.
function vesScenes(t, M) {
  const X = vesXI(t),
    B = t.sq.filter((p) => p && !p.inj && !X.includes(p)),
    F = X.filter((p) => p.p == 'ATT' || p.p == 'MID').sort((a, b) => b.o - a.o),
    pick = (a) => a[(Math.random() * a.length) | 0],
    o = [];
  if (F.length >= 2) {
    const [A, C] = F;
    o.push({
      txt: `${A.n} and ${C.n} both want to take the free kicks today. Tempers are rising in the dressing room.`,
      op: [
        [`Give the free kicks to ${A.n}`, () => (vesMo(A, 5), vesMo(C, -4), vesAdd(A, C, -1), `${A.n} is delighted, ${C.n} sulks.`)],
        [`Give the free kicks to ${C.n}`, () => (vesMo(C, 5), vesMo(A, -4), vesAdd(A, C, -1), `${C.n} is delighted, ${A.n} sulks.`)],
        ['Ask them to sort it out between themselves', () => (vesAdd(A, C, 1), vesMo(A, 1), vesMo(C, 1), 'They come to an agreement: their bond grows.')],
      ],
    });
  }
  if (B.length) {
    const A = B.slice().sort((a, b) => (a.mo ?? 60) - (b.mo ?? 60))[0];
    o.push({
      txt: `${A.n} comes to see you before the match: he isn't playing enough and is starting to doubt himself.`,
      op: [
        ['Reassure him', () => (vesMo(A, 4), `${A.n} leaves a little reassured.`)],
        ['Promise him his chance in the next 3 matches', () => ((S.vesP = { n: A.n, by: S.md + 3 }), vesMo(A, 7), `${A.n} is now waiting for his chance: keep your promise!`)],
        ['Tell him to fight for it in training', () => (vesMo(A, -2), (A.xp = (A.xp || 0) + 6), `${A.n} grits his teeth and trains harder.`)],
      ],
    });
  }
  if (X.length >= 2) {
    const A = pick(X),
      C = pick(X.filter((p) => p !== A));
    o.push({
      txt: `${A.n} and ${C.n} clashed in training, and the atmosphere is heavy before the match.`,
      op: [
        ['Reconcile them in front of the group', () => (vesAdd(A, C, 1), vesMo(A, 2), vesMo(C, 2), 'A handshake in front of everyone: the atmosphere relaxes.')],
        ['Punish both of them', () => (vesMo(A, -3), vesMo(C, -3), (M.vb = (M.vb || 0) + 0.02), 'The group got the message: maximum focus.')],
        ['Let it go', () => (vesAdd(A, C, -1), (M.vb = (M.vb || 0) - 0.01), 'The tension is still palpable on the pitch.')],
      ],
    });
    const D = X.filter((p) => X.some((q) => q !== p && vesRel(p, q) >= 0));
    if (D.length >= 2) {
      const A2 = pick(D),
        C2 = pick(D.filter((p) => p !== A2));
      o.push({
        txt: `${A2.n} and ${C2.n} get on brilliantly and offer to stay after training to work on their combinations.`,
        op: [
          ['Encourage them', () => (vesAdd(A2, C2, 2), (A2.xp = (A2.xp || 0) + 3), (C2.xp = (C2.xp || 0) + 3), 'A real duo is being born.')],
          ['Stay neutral', () => 'They work together a little, nothing more.'],
        ],
      });
    }
    const cap = X.find((p) => isCap(p, t)),
      rv = cap && X.filter((p) => p !== cap && p.age >= 25).sort((a, b) => b.o - a.o)[0];
    if (cap && rv)
      o.push({
        txt: `${rv.n} thinks he would make a better captain than ${cap.n}, and says so in front of everyone.`,
        op: [
          [`Back ${cap.n}`, () => (vesMo(cap, 4), vesMo(rv, -4), vesAdd(cap, rv, -1), `${cap.n} keeps the armband, ${rv.n} is offended.`)],
          [`Calm ${rv.n} by giving him more responsibility`, () => (vesMo(rv, 3), vesMo(cap, -1), `${rv.n} feels listened to, ${cap.n} slightly less so.`)],
        ],
      });
  }
  // Ambiance après un gros résultat.
  const L = calList().filter((e) => e.played && e.my != null && e.c != 'N'),
    l = L[L.length - 1];
  if (l && l.op - l.my >= 2)
    o.push({
      txt: `After the heavy defeat against ${l.opp.name} (${l.my}-${l.op}), the dressing room is downcast.`,
      op: [
        ['Calmly rally the group', () => (X.forEach((p) => vesMo(p, 3)), 'Heads go back up.')],
        ['Raise your voice', () => (X.forEach((p) => vesMo(p, -2)), (M.vb = (M.vb || 0) + 0.03), 'Stung, the players want to react.')],
        ['Say nothing', () => 'The silence weighs on the dressing room.'],
      ],
    });
  else if (l && l.my - l.op >= 2)
    o.push({
      txt: `After the big win against ${l.opp.name} (${l.my}-${l.op}), some players already see themselves as champions.`,
      op: [
        ['Keep their feet on the ground', () => ((M.vb = (M.vb || 0) + 0.02), 'The group stays focused.')],
        ['Let them enjoy it', () => (X.forEach((p) => vesMo(p, 3)), (M.vb = (M.vb || 0) - 0.01), 'The mood is euphoric, perhaps a little too much.')],
      ],
    });
  return o;
}
// Avant votre match : une scène de vestiaire de temps en temps (un match sur trois environ).
function vesTry(M) {
  try {
    if (!M || M.t.indexOf(me()) < 0 || S.vesD === S.day + ':' + S.md) return;
    const t = me();
    // Promesse de temps de jeu : tenue si le joueur démarre, sinon il le prend mal.
    if (S.vesP) {
      const P = t.sq.find((p) => p.n == S.vesP.n);
      if (!P) S.vesP = null;
      else if (vesXI(t).includes(P)) {
        S.vesP = null;
        vesMo(P, 3);
      } else if (S.md >= S.vesP.by) {
        S.vesP = null;
        vesMo(P, -10);
        mail('Dressing room: promise broken', `${P.n} didn't get the chance you promised him. He is very disappointed and his morale suffers.`);
      }
    }
    if (Math.random() > 0.33) return;
    const sc = vesScenes(t, M);
    if (!sc.length) return;
    S.vesD = S.day + ':' + S.md;
    V.ves = { ...sc[(Math.random() * sc.length) | 0], res: null };
  } catch (e) {}
}
function vesPick(j) {
  const v = V.ves,
    M = V.m;
  if (!v || v.res) return;
  const [l, fn] = v.op[j];
  v.res = fn() || '';
  S.vesH = S.vesH || [];
  S.vesH.unshift({ d: S.day, t: v.txt, c: l, r: v.res });
  if (S.vesH.length > 12) S.vesH.length = 12;
  if (M) M.lg.push(`🗣️ Dressing room: ${l}. ${v.res}`);
  save();
  render();
}
function vesBox() {
  const v = V.ves;
  if (!v || V.menu) return '';
  return `<div class="mo vesm"><div class="card vesc"><div class="vesh"><b>Dressing-room life</b><span class="mu">before the match</span></div><p class="vest">${v.txt}</p>${
    v.res
      ? `<div class="vesr">${v.res}</div><button class="p" onclick="V.ves=null;render()">Back to the match</button>`
      : `<div class="vesb">${v.op.map((o, j) => `<button onclick="vesPick(${j})">${o[0]}</button>`).join('')}</div>`
  }</div></div>`;
}
// Sous-onglet « Vestiaire » de l'Équipe : binômes, rivalités et dernières décisions.
function vesView(t) {
  const R = S.rel || {},
    has = (n) => t.sq.some((p) => p && p.n == n),
    rows = Object.entries(R)
      .map(([k, v]) => [k.split('|'), v])
      .filter(([[a, b]]) => has(a) && has(b)),
    duo = rows.filter((r) => r[1] >= 2).sort((a, b) => b[1] - a[1]),
    riv = rows.filter((r) => r[1] <= -2).sort((a, b) => a[1] - b[1]),
    li = (r, ic) => `<div class="row"><span class="nm">${ic} ${r[0][0]} and ${r[0][1]}</span><b>${r[1] > 0 ? '+' : ''}${r[1]}</b></div>`;
  return `<div class="card wide"><b>Dressing-room life</b>${hp('ves')}<div class="mu" style="margin:4px 0 8px">Before some matches, a small conflict or a request from the players awaits you: your answer affects their morale and the atmosphere. A duo fielded in the starting line-up gives the team a slight bonus (+2%), a rivalry a slight penalty (−2%), within a limit of ±6%.</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px"><div><b>Duos</b>${duo.map((r) => li(r, '🤝')).join('') || '<div class="mu">No duos yet.</div>'}</div><div><b>Rivalries</b>${riv.map((r) => li(r, '⚡')).join('') || '<div class="mu">No rivalries yet.</div>'}</div></div>
${S.vesP ? `<div class="mu" style="margin-top:8px">Promise in progress: play <b>${S.vesP.n}</b> within ${Math.max(0, S.vesP.by - S.md)} match(es).</div>` : ''}
<b style="display:block;margin-top:10px">Latest decisions</b>${(S.vesH || []).map((h) => `<div class="row" style="align-items:flex-start"><span class="nm"><span class="mu">${fmtDay(h.d)}</span> · ${h.c}<br><span class="mu">${h.r}</span></span></div>`).join('') || '<div class="mu">No decisions yet.</div>'}</div>`;
}
