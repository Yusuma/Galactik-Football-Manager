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
      ? pick([`${t.name} atomise ${o}`, `Démonstration de ${t.name} face à ${o}`, `${o} balayé par ${t.name}`])
      : df > 0
        ? pick([`${t.name} s’impose face à ${o}`, `Victoire précieuse de ${t.name} contre ${o}`, `${t.name} fait plier ${o}`])
        : df == 0
          ? pick([`${t.name} et ${o} dos à dos`, `Match nul entre ${t.name} et ${o}`, `${t.name} et ${o} se neutralisent`])
          : df <= -3
            ? pick([`Soirée noire pour ${t.name} face à ${o}`, `${t.name} sombre contre ${o}`, `${o} corrige ${t.name}`])
            : pick([`${t.name} trébuche contre ${o}`, `${o} fait tomber ${t.name}`, `Revers pour ${t.name} face à ${o}`]);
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
      `Selon nos informations, ${p.n} (${x.name}) serait suivi de près par plusieurs clubs de la Ligue.`,
      `Ambiance tendue chez ${x.name} : ${p.n} n’aurait pas apprécié son dernier passage sur le banc.`,
      `${p.n} (${x.name}) aurait refusé une prolongation de contrat. Le mercato pourrait s’agiter.`,
    ]);
  }
  // Contenu caché : rumeur mystérieuse une fois la série de mails terminée (ratée ou réussie).
  const qr = npQ(pick);
  if (qr) rum = qr;
  // En bref : le plus large score de la journée chez les autres clubs.
  let brf = '';
  const H = (S.hist || [])[last.k] || [],
    oth = H.filter((r) => r[0] != S.t && r[1] != S.t).sort((a, b) => Math.abs(b[2] - b[3]) - Math.abs(a[2] - a[3]))[0];
  if (oth) brf = `Le score de la journée : ${S.teams[oth[0]].name} ${oth[2]}-${oth[3]} ${S.teams[oth[1]].name}.`;
  S.np = S.np || [];
  const no = (S.npN = (S.npN || 0) + 1);
  S.np.push({ no, d: S.day, h, dvn: S.ctx == 'C' ? '' : dvName(dvOf(t)), sub: `Score final ${last.my}-${last.op} · ${last.h ? 'à domicile' : 'à l’extérieur'} · ${last.k + 1}e journée`, pw: pw ? { n: pw[0].n, r: pw[1], p: pw[0].p } : null, tb, rum, brf });
  if (S.np.length > 12) S.np.shift();
  mail('Arcadia News : l’édition de la semaine', `La nouvelle édition d’Arcadia News est sortie. À la une : « ${h} ».\n\nTouchez « Lire le journal » pour la parcourir.`);
  if (S.mail[0] && /^Arcadia News : l’édition/.test(S.mail[0].t)) S.mail[0].np = no;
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
            'Plusieurs clubs de la Ligue auraient reçu ces dernières semaines des mails sans signature. Un mystérieux expéditeur leur demanderait de remplir d’étranges conditions pour être invités à une compétition dont personne ne veut parler. Nos sources s’arrêtent là.',
            'Rumeur tenace dans les couloirs de la Ligue : un inconnu sonderait les clubs par mail avec des consignes curieuses. Ceux qui n’obéissent pas n’auraient plus jamais de nouvelles.',
            'Un correspondant anonyme chercherait des clubs prêts à tout pour rejoindre une compétition clandestine. Personne n’a voulu nous en dire plus.',
          ]
        : [
            'On murmure qu’un club de la Ligue aurait rempli toutes les conditions d’un mystérieux correspondant, et gagné sa place dans une compétition souterraine dont personne ne connaît le nom.',
            'Des témoins parlent de rencontres nocturnes, loin des stades officiels, réservées à ceux qui ont su obéir à un étrange messager. Arcadia News n’a rien pu confirmer.',
            'Un mystérieux expéditeur continuerait d’écrire aux clubs. L’un d’eux aurait accepté toutes ses conditions. Lequel ? Le silence est total.',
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
  return `<div class="mo npm" onclick="if(event.target===this){V.np=0;render()}"><div class="npp"><div class="nph"><span>Édition n° ${I.no}</span><b>ARCADIA NEWS</b><span>${fmtDay(I.d)}</span></div>
<h2 class="npt">${I.h}</h2><div class="nps">${I.sub}</div>
<div class="npc"><div><h3>Le joueur de la semaine</h3>${p ? `<div class="npj">${pc(p, '', '')}</div>` : ''}${I.pw ? `<p><b>${I.pw.n}</b> a été le meilleur des siens, avec une note de <b>${String(I.pw.r).replace('.', ',')}</b>.</p>` : '<p>Pas de joueur de la semaine cette fois.</p>'}</div>
<div><h3>Le classement</h3>${I.dvn ? `<div class="npdv">${I.dvn}</div>` : ''}<table class="npk">${I.tb.map((r) => `<tr class="${r[3] ? 'me' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]} pts</td></tr>`).join('')}</table>${I.rum ? `<h3>La rumeur</h3><p>${I.rum}</p>` : ''}${I.brf ? `<h3>En bref</h3><p>${I.brf}</p>` : ''}</div></div>
<div class="ctl" style="justify-content:center;margin-top:10px"><button class="p" onclick="V.np=0;render()">Refermer le journal</button></div></div></div>`;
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
      txt: `${A.n} et ${C.n} veulent tous les deux tirer les coups francs aujourd’hui. Le ton monte dans le vestiaire.`,
      op: [
        [`Confier les coups francs à ${A.n}`, () => (vesMo(A, 5), vesMo(C, -4), vesAdd(A, C, -1), `${A.n} est ravi, ${C.n} fait la tête.`)],
        [`Confier les coups francs à ${C.n}`, () => (vesMo(C, 5), vesMo(A, -4), vesAdd(A, C, -1), `${C.n} est ravi, ${A.n} fait la tête.`)],
        ['Leur demander de s’arranger entre eux', () => (vesAdd(A, C, 1), vesMo(A, 1), vesMo(C, 1), 'Ils se mettent d’accord : leur complicité grandit.')],
      ],
    });
  }
  if (B.length) {
    const A = B.slice().sort((a, b) => (a.mo ?? 60) - (b.mo ?? 60))[0];
    o.push({
      txt: `${A.n} vient te voir avant le match : il ne joue pas assez et commence à douter.`,
      op: [
        ['Le rassurer', () => (vesMo(A, 4), `${A.n} repart un peu rassuré.`)],
        ['Lui promettre sa chance dans les 3 prochains matchs', () => ((S.vesP = { n: A.n, by: S.md + 3 }), vesMo(A, 7), `${A.n} attend maintenant sa chance : tiens ta promesse !`)],
        ['Lui dire de se battre à l’entraînement', () => (vesMo(A, -2), (A.xp = (A.xp || 0) + 6), `${A.n} serre les dents et s’entraîne plus dur.`)],
      ],
    });
  }
  if (X.length >= 2) {
    const A = pick(X),
      C = pick(X.filter((p) => p !== A));
    o.push({
      txt: `${A.n} et ${C.n} se sont accrochés à l’entraînement, et l’ambiance est lourde avant le match.`,
      op: [
        ['Les réconcilier devant le groupe', () => (vesAdd(A, C, 1), vesMo(A, 2), vesMo(C, 2), 'Poignée de main devant tout le monde : l’ambiance se détend.')],
        ['Sanctionner les deux', () => (vesMo(A, -3), vesMo(C, -3), (M.vb = (M.vb || 0) + 0.02), 'Le groupe a compris le message : concentration maximale.')],
        ['Laisser couler', () => (vesAdd(A, C, -1), (M.vb = (M.vb || 0) - 0.01), 'La tension reste palpable sur le terrain.')],
      ],
    });
    const D = X.filter((p) => X.some((q) => q !== p && vesRel(p, q) >= 0));
    if (D.length >= 2) {
      const A2 = pick(D),
        C2 = pick(D.filter((p) => p !== A2));
      o.push({
        txt: `${A2.n} et ${C2.n} s’entendent à merveille et proposent de rester après l’entraînement pour travailler leurs combinaisons.`,
        op: [
          ['Les encourager', () => (vesAdd(A2, C2, 2), (A2.xp = (A2.xp || 0) + 3), (C2.xp = (C2.xp || 0) + 3), 'Un vrai binôme est en train de naître.')],
          ['Rester neutre', () => 'Ils travaillent un peu ensemble, sans plus.'],
        ],
      });
    }
    const cap = X.find((p) => isCap(p, t)),
      rv = cap && X.filter((p) => p !== cap && p.age >= 25).sort((a, b) => b.o - a.o)[0];
    if (cap && rv)
      o.push({
        txt: `${rv.n} estime qu’il ferait un meilleur capitaine que ${cap.n}, et le dit devant tout le monde.`,
        op: [
          [`Soutenir ${cap.n}`, () => (vesMo(cap, 4), vesMo(rv, -4), vesAdd(cap, rv, -1), `${cap.n} garde le brassard, ${rv.n} est vexé.`)],
          [`Calmer ${rv.n} en lui confiant plus de responsabilités`, () => (vesMo(rv, 3), vesMo(cap, -1), `${rv.n} se sent écouté, ${cap.n} un peu moins.`)],
        ],
      });
  }
  // Ambiance après un gros résultat.
  const L = calList().filter((e) => e.played && e.my != null && e.c != 'N'),
    l = L[L.length - 1];
  if (l && l.op - l.my >= 2)
    o.push({
      txt: `Après la lourde défaite contre ${l.opp.name} (${l.my}-${l.op}), le vestiaire est abattu.`,
      op: [
        ['Remobiliser le groupe calmement', () => (X.forEach((p) => vesMo(p, 3)), 'Les têtes se relèvent.')],
        ['Hausser le ton', () => (X.forEach((p) => vesMo(p, -2)), (M.vb = (M.vb || 0) + 0.03), 'Piqués au vif, les joueurs veulent réagir.')],
        ['Ne rien dire', () => 'Le silence pèse dans le vestiaire.'],
      ],
    });
  else if (l && l.my - l.op >= 2)
    o.push({
      txt: `Après la large victoire contre ${l.opp.name} (${l.my}-${l.op}), certains joueurs se voient déjà champions.`,
      op: [
        ['Garder les pieds sur terre', () => ((M.vb = (M.vb || 0) + 0.02), 'Le groupe reste concentré.')],
        ['Les laisser savourer', () => (X.forEach((p) => vesMo(p, 3)), (M.vb = (M.vb || 0) - 0.01), 'L’ambiance est euphorique, peut-être un peu trop.')],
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
        mail('Vestiaire : promesse non tenue', `${P.n} n’a pas eu la chance que vous lui aviez promise. Il est très déçu et son moral s’en ressent.`);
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
  if (M) M.lg.push(`🗣️ Vestiaire : ${l}. ${v.res}`);
  save();
  render();
}
function vesBox() {
  const v = V.ves;
  if (!v || V.menu) return '';
  return `<div class="mo vesm"><div class="card vesc"><div class="vesh"><b>Vie du vestiaire</b><span class="mu">avant le match</span></div><p class="vest">${v.txt}</p>${
    v.res
      ? `<div class="vesr">${v.res}</div><button class="p" onclick="V.ves=null;render()">Retour au match</button>`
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
    li = (r, ic) => `<div class="row"><span class="nm">${ic} ${r[0][0]} et ${r[0][1]}</span><b>${r[1] > 0 ? '+' : ''}${r[1]}</b></div>`;
  return `<div class="card wide"><b>Vie du vestiaire</b>${hp('ves')}<div class="mu" style="margin:4px 0 8px">Avant certains matchs, un petit conflit ou une demande des joueurs t’attend : ta réponse joue sur leur moral et sur l’ambiance. Un binôme aligné dans le onze de départ donne un léger bonus à l’équipe (+2 %), une rivalité un léger malus (−2 %), dans la limite de ±6 %.</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px"><div><b>Binômes</b>${duo.map((r) => li(r, '🤝')).join('') || '<div class="mu">Aucun binôme pour l’instant.</div>'}</div><div><b>Rivalités</b>${riv.map((r) => li(r, '⚡')).join('') || '<div class="mu">Aucune rivalité pour l’instant.</div>'}</div></div>
${S.vesP ? `<div class="mu" style="margin-top:8px">Promesse en cours : faire jouer <b>${S.vesP.n}</b> d’ici ${Math.max(0, S.vesP.by - S.md)} match(s).</div>` : ''}
<b style="display:block;margin-top:10px">Dernières décisions</b>${(S.vesH || []).map((h) => `<div class="row" style="align-items:flex-start"><span class="nm"><span class="mu">${fmtDay(h.d)}</span> · ${h.c}<br><span class="mu">${h.r}</span></span></div>`).join('') || '<div class="mu">Aucune décision pour l’instant.</div>'}</div>`;
}
