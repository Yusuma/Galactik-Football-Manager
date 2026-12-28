// ======================================================================
// COMPTE RENDU DE MATCH PAR MAIL
// Après chacun de vos matchs, Brenn Castellan (entraîneur adjoint, cellule vidéo) envoie un compte
// rendu : un titre centré sur le joueur qui a sorti du lot, quelques paragraphes sur le match et la
// situation de l'équipe, et deux pièces jointes (fiche du match avec les statistiques, fiche de
// l'équipe avec les joueurs clés). Désactivable dans Paramètres > Notifications.
// ======================================================================
const CR_POS = { GK: 'gardien', DEF: 'défenseur', MID: 'milieu', ATT: 'attaquant' };
const crPick = (a) => a[(Math.random() * a.length) | 0];
const crEN = () => typeof LANG == 'function' && LANG() == 'en';
// Rang affiché (« 3e » en français, « 3rd » en anglais).
const crOrd = (n) => (crEN() ? n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th') : n + 'e');
// Nom du stade d’un club.
const crStade = (n) => (crEN() ? n + ' Stadium' : 'Stade de ' + n);
const crPl = (n, s) => n + ' ' + s + (n > 1 ? 's' : '');

// Construit et envoie le compte rendu du match M (appelé après l'enregistrement des statistiques).
function crMail(M) {
  try {
    if (!S || ST.crm === 0 || !M || !M.t || M.ab) return;
    const s = M.t.indexOf(me());
    if (s < 0) return;
    const T = M.t[s],
      O = M.t[1 - s],
      my = M.sc[s],
      op = M.sc[1 - s],
      res = my > op ? 'v' : my < op ? 'd' : 'n',
      gc = S.ctx == 'C',
      ko = !!M.cup,
      cmp = gc ? 'Galactik Cup' : ko ? 'Coupe de la Ligue' : 'Galactik League',
      phase = gc ? (ko ? 'Phase finale' : 'Phase de poules') : ko ? 'Phase finale' : 'Journée ' + (S.md + 1),
      home = s == 0,
      lieu = gc ? GEN : crStade(M.t[0].name);
    // Joueurs de votre équipe, du mieux noté au moins bien noté.
    const RT = ((M.rt || [])[s] || []).slice().sort((a, b) => b[2] - a[2]);
    if (!RT.length) return;
    const top = RT[0],
      P = T.sq.find((q) => q && q.n == top[0]),
      pos = CR_POS[top[1]] || 'joueur',
      sc = [];
    // Buteurs des deux équipes, avec la minute.
    (M.lg || []).forEach((l) => {
      const mm = /^(\d+)’/.exec(String(l)),
        g = String(l).match(/BUT (?:sur penalty |sur coup franc )?! (.+?)<\/b> \((.+?)\)/);
      if (mm && g) sc.push([+mm[1], g[1], M.t.findIndex((t) => t.name == g[2])]);
    });
    // Classement et série en cours.
    let rk = 0,
      nt = 0;
    try {
      const G = stdg(grpOf(me()));
      rk = G.indexOf(me()) + 1;
      nt = G.length;
    } catch (e) {}
    let L5 = [];
    try {
      L5 = (stK().log || []).filter((x) => x.s == S.season).slice(-5);
    } catch (e) {}
    const w5 = L5.filter((x) => x.g > x.c).length,
      d5 = L5.filter((x) => x.g == x.c).length,
      l5 = L5.filter((x) => x.g < x.c).length;
    let ser = 0,
      st = null;
    for (let k = L5.length - 1; k >= 0; k--) {
      const r = L5[k].g > L5[k].c ? 'v' : L5[k].g < L5[k].c ? 'd' : 'n';
      if (st == null) st = r;
      if (r != st) break;
      ser++;
    }
    let unb = 0;
    for (let k = L5.length - 1; k >= 0 && L5[k].g >= L5[k].c; k--) unb++;
    // Version anglaise du texte (langue choisie dans les paramètres).
    const EN = crEN();
    let tt, p1, p2, p3, p4;
    if (EN) {
      const ENP = { GK: 'keeper', DEF: 'defender', MID: 'midfielder', ATT: 'striker' },
        pe = ENP[top[1]] || 'player',
        pl = (n, w) => n + ' ' + w + (n != 1 ? 's' : ''),
        ps = /s$/i.test(T.name) ? T.name + '’' : T.name + '’s',
        ord = crOrd;
      tt =
        res == 'v'
          ? crPick([`${top[0]} stands out in ${ps} win`, `${top[0]} leads ${T.name} to victory`, `${top[0]} shines in ${ps} success`])
          : res == 'n'
            ? crPick([`${top[0]} stands out in ${ps} draw`, `${top[0]} impresses despite ${ps} draw`])
            : crPick([`${top[0]} stays afloat despite ${ps} defeat`, `${top[0]}, the only bright spot in ${ps} defeat`]);
      const when = crPick(['this afternoon', 'tonight', 'today']);
      p1 =
        (res == 'v' ? `${T.name} beat ${O.name} (${my}-${op})` : res == 'n' ? `${T.name} drew with ${O.name} (${my}-${op})` : `${T.name} lost to ${O.name} (${my}-${op})`) +
        ` ${gc ? 'at ' + GEN : home ? 'at home' : 'at ' + crStade(O.name)} ${when}. I kept a particularly close eye on ${top[0]}.`;
      const g = top[3] || 0,
        a = top[4] || 0,
        art = 'The ' + pe;
      if (g >= 2) p2 = `${art} made the difference with ${pl(g, 'goal')}${a ? ' and ' + pl(a, 'assist') : ''}: a complete performance.`;
      else if (g == 1) p2 = `${art} showed what he can do by finding the net${a ? ', on top of ' + (a > 1 ? a + ' assists' : 'an assist') : ''}.`;
      else if (a) p2 = `${art} weighed on the game by providing ${a > 1 ? a + ' assists' : 'an assist'}.`;
      else if (top[1] == 'GK') p2 = op == 0 ? `${art} kept a clean sheet with several key saves.` : `${art} made save after save to keep his team in the game.`;
      else p2 = `${art} was the most consistent player in his team, never dropping the pace.`;
      const v = top[2];
      p3 = `${top[0]} looked in ${v >= 8 ? 'outstanding form' : v >= 7 ? 'good form' : 'decent form'} for ${T.name} and delivered a ${v >= 8 ? 'remarkable' : v >= 7 ? 'solid' : 'respectable'} performance (rating ${v.toFixed(1)}).`;
      const serie = ser >= 3 && st == 'v' ? `after a run of ${ser} wins` : ser >= 3 && st == 'd' ? `after ${ser} defeats in a row` : unb >= 3 ? `after a run of ${unb} games unbeaten` : '';
      p4 = '';
      if (L5.length) {
        if (rk && !gc && !ko) p4 = `${T.name} sit ${ord(rk)} out of ${nt} in the table${serie ? ', ' + serie : ''}. `;
        else if (serie) p4 = (st == 'd' && ser >= 3 ? `${T.name} are going through a rough patch, ` : `${T.name} are on a good run, `) + serie + '. ';
        p4 += `The team has ${pl(w5, 'win')}, ${pl(d5, 'draw')} and ${pl(l5, 'defeat')} in its last ${L5.length} games.`;
      }
    } else {
      // Titre.
      tt =
        res == 'v'
          ? crPick([`${top[0]} au-dessus du lot lors de la victoire de ${T.name}`, `${top[0]} guide ${T.name} vers la victoire`, `${top[0]} brille dans le succès de ${T.name}`])
          : res == 'n'
            ? crPick([`${top[0]} au-dessus du lot lors du match nul de ${T.name}`, `${top[0]} se distingue malgré le nul de ${T.name}`])
            : crPick([`${top[0]} surnage malgré la défaite de ${T.name}`, `${top[0]}, seul motif de satisfaction après la défaite de ${T.name}`]);
      // Corps du mail.
      const quand = crPick(['cet après-midi', 'ce soir', 'aujourd’hui']);
      p1 =
          (res == 'v' ? `${T.name} s’est imposé face à ${O.name} (${my}-${op})` : res == 'n' ? `${T.name} a fait match nul face à ${O.name} (${my}-${op})` : `${T.name} s’est incliné face à ${O.name} (${my}-${op})`) +
          ` ${gc ? 'au ' + GEN : home ? 'à domicile' : 'au ' + crStade(O.name)} ${quand}. J’ai notamment suivi de près ${top[0]}.`;
      const g = top[3] || 0,
        a = top[4] || 0;
      const art = /^[aeiouéè]/.test(pos) ? 'L’' + pos : 'Le ' + pos;
      if (g >= 2) p2 = `${art} a fait la différence avec ${crPl(g, 'but')}${a ? ' et ' + (a > 1 ? a + ' passes décisives' : 'une passe décisive') : ''} : un match plein.`;
      else if (g == 1) p2 = `${art} a montré de quoi il était capable en trouvant le chemin des filets${a ? ', en plus d’' + (a > 1 ? a + ' passes décisives' : 'une passe décisive') : ''}.`;
      else if (a) p2 = `${art} a pesé sur le jeu en délivrant ${a > 1 ? a + ' passes décisives' : 'une passe décisive'}.`;
      else if (top[1] == 'GK') p2 = op == 0 ? `Le ${pos} a gardé sa cage inviolée avec plusieurs arrêts décisifs.` : `Le ${pos} a multiplié les arrêts pour garder son équipe dans le match.`;
      else p2 = `${art} a été le joueur le plus régulier de son équipe, sans jamais baisser de rythme.`;
      const v = top[2];
      p3 = `${top[0]} est apparu en ${v >= 8 ? 'très grande forme' : v >= 7 ? 'bonne forme' : 'forme correcte'} pour ${T.name} et a conclu une prestation ${v >= 8 ? 'remarquable' : v >= 7 ? 'solide' : 'honnête'} (note ${v.toFixed(1)}).`;
      const serie =
        ser >= 3 && st == 'v' ? `à la suite d’une série de ${ser} victoires` : ser >= 3 && st == 'd' ? `après ${ser} défaites consécutives` : unb >= 3 ? `à la suite d’une série de ${unb} matchs sans défaite` : '';
      p4 = '';
      if (L5.length) {
        if (rk && !gc && !ko) p4 = `${T.name} occupe la ${rk}e place du classement sur ${nt}${serie ? ', ' + serie : ''}. `;
        else if (serie) p4 = (st == 'd' && ser >= 3 ? `${T.name} traverse une mauvaise passe, ` : `${T.name} reste sur une belle dynamique, `) + serie + '. ';
        p4 += `L’équipe compte ${crPl(w5, 'victoire')}, ${crPl(d5, 'nul')} et ${crPl(l5, 'défaite')} lors de ses ${L5.length} derniers matchs.`;
      }
}
    const b = [p1, p2, p3, p4].filter(Boolean).join('\n\n');
    // Pièces jointes : données légères conservées avec le mail.
    const sq = T.sq.filter(Boolean),
      age = sq.length ? Math.round((10 * sq.reduce((x, q) => x + (q.age || 0), 0)) / sq.length) / 10 : 0,
      tp = M.st.poss[0] + M.st.poss[1] || 1,
      po = Math.round((100 * M.st.poss[0]) / tp);
    const cr = {
      cmp,
      ph: phase,
      li: lieu,
      rk: !gc && !ko && rk ? rk : 0,
      n: [M.t[0].name, M.t[1].name],
      em: [M.t[0].em, M.t[1].em],
      sc: M.sc.slice(),
      g: sc.slice(0, 12),
      st: [
        ['Tirs', M.st.tir[0], M.st.tir[1]],
        ['Tirs cadrés', M.st.cad[0], M.st.cad[1]],
        ['Passes', M.st.pas[0], M.st.pas[1]],
        ['Fautes', M.st.fau[0], M.st.fau[1]],
        ['Possession', po, 100 - po, 1],
      ],
      me: s,
      tm: T.name,
      nj: sq.length,
      ag: age,
      k: RT.slice(0, 3).map((r) => [r[0], r[1], r[2]]),
      rp: !gc && !ko ? 'L:' + S.md : '',
    };
    mailNow(tt, b);
    S.mail[0].cr = cr;
    S.mail[0].f = { n: 'Brenn Castellan', e: 'cellule.video@' + slug(T.name) + '.gal', i: '🎥', k: '#2f6fd6' };
  } catch (e) {}
}
// Étoiles (sur 5) à partir de la note de match.
const crStars = (v) => {
  const x = Math.max(0, Math.min(5, (v - 5) * 1.25)),
    f = Math.floor(x),
    h = x - f >= 0.5 ? 1 : 0;
  return '★'.repeat(f) + (h ? '⯪' : '') + '☆'.repeat(5 - f - h);
};
// Pièces jointes et actions affichées sous le texte du mail.
function crBox(c) {
  try {
    const t = (n) => (S.teams || []).find((x) => x.name == n),
      gl = (k) =>
        c.g
          .filter((x) => x[2] == k)
          .map((x) => `<div><svg class="ic" aria-hidden="true"><use href="#i-ball"/></svg> ${x[1]} ${x[0]}’</div>`)
          .join('') || '<div class="mu">—</div>',
      bar = ([l, a, b, pc]) => {
        const tt = a + b || 1;
        return `<div class="gcrs"><div class="gcrsl"><b>${a}${pc ? ' %' : ''}</b><span>${l}</span><b>${b}${pc ? ' %' : ''}</b></div><div class="gcrsb"><i class="a" style="width:${(100 * a) / tt}%"></i><i class="b" style="width:${(100 * b) / tt}%"></i></div></div>`;
      },
      kp = c.k
        .map(([n, po, v]) => {
          const p = (me().sq || []).find((q) => q && q.n == n);
          return `<div class="gcrk"${p ? ` role="button" tabindex="0" onclick="prof('sq',${me().sq.indexOf(p)})"` : ''}><span class="gcrkp">${po}</span><b>${n}</b><span class="gcrkv" title="Note du match : ${v.toFixed(1)}">${crStars(v)}</span></div>`;
        })
        .join('');
    return `<div class="gcrw"><div class="gcrpj">Pièces jointes</div><div class="gcrg">
<div class="gcrc gcrm"><div class="gcrh">Compte-rendu</div><div class="gcrb"><div class="gcrl">
<div class="mu gcrt">${c.cmp} · ${c.ph}</div><div class="mu gcrt">${c.li}${c.rk ? ' · ' + crOrd(c.rk) : ''}</div>
<div class="gcrsc"><div><span class="cnl">${c.em[0]}</span><b>${c.n[0]}</b></div><b class="gcrn">${c.sc[0]} - ${c.sc[1]}</b><div><span class="cnl">${c.em[1]}</span><b>${c.n[1]}</b></div></div>
<div class="gcrbt"><div>${gl(0)}</div><div>${gl(1)}</div></div></div>
<div class="gcrr"><div class="gcrst">Stats du match</div>${c.st.map(bar).join('')}</div></div></div>
<div class="gcrc"><div class="gcrh">${c.tm}</div><div class="gcrq"><div><b>${c.nj} joueurs</b></div><div class="mu" style="text-align:right">Âge moyen<br><b>${c.ag} ans</b></div></div><div class="gcrst" style="text-align:left;padding:0 12px">Joueurs clés</div>${kp}</div>
</div><div class="gcra"><b>Actions possibles</b><div class="ctl">${c.rp ? `<button onclick="V.tab='cal';V.rp='${c.rp}';render()">Voir le rapport complet</button>` : ''}<button onclick="go2('club')">Voir l’effectif</button></div></div></div>`;
  } catch (e) {
    return '';
  }
}
