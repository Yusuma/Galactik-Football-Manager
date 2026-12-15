// OUTIL DE SÉCURITÉ de Galactik Manager.
// Lancement : node .github/securite/audit.js            (fichiers actuels)
//             node .github/securite/audit.js --historique (fichiers + tout l'historique Git)
// Lancé aussi automatiquement par GitHub Actions (workflow « Sécurité ») à chaque push et chaque lundi.
// Code de sortie 1 = au moins un problème GRAVE (le workflow échoue et GitHub vous prévient par e-mail).
// Aucune dépendance : Node.js seul.
const fs = require('fs'),
  path = require('path'),
  { execSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const R = { grave: [], attention: [], ok: [] };
const add = (n, m) => R[n].push(m);
const git = (c) => execSync('git ' + c, { cwd: root, maxBuffer: 1 << 30 }).toString();

// 1) Motifs de secrets (clés, jetons, mots de passe).
const SECRETS = [
  ['Clé privée Tauri / minisign', /dW50cnVzdGVkIGNvbW1lbnQ6IHJzaWdu|untrusted comment: (rsign|minisign) (encrypted )?secret key/],
  ['Clé privée PEM', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Jeton GitHub', /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|github_pat_[A-Za-z0-9_]{60,}/],
  ['Clé AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['Clé Google API', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Jeton Slack', /\bxox[baprs]-[0-9A-Za-z-]{10,}/],
  ['Clé OpenAI / Anthropic', /\bsk-(ant-)?[A-Za-z0-9_-]{32,}/],
  ['Mot de passe en clair', /\b(password|passwd|mot_?de_?passe|secret|api[_-]?key|token)\s*[:=]\s*["'][^"'\s]{8,}["']/i],
];
// 2) Fichiers qui ne doivent jamais être publiés.
const FICHIERS = /(^|\/)(\.env(\..*)?|.*\.(key|pem|p12|pfx|keystore|jks)|id_(rsa|ed25519|ecdsa)|credentials\.json|.*\.js\.map|\.DS_Store|Thumbs\.db|.*\.(bak|log|sqlite|db))$/i;

const suivis = git('ls-files -z').split('\0').filter(Boolean);
const texte = (f) => /\.(js|json|html|css|md|txt|yml|yaml|toml|rs|webmanifest|gitignore|gitattributes)$/i.test(f) || !path.extname(f);
let n = 0;
for (const f of suivis) {
  if (FICHIERS.test(f)) add('grave', `Fichier sensible publié dans le dépôt : ${f}`);
  if (!texte(f)) continue;
  let s;
  try {
    s = fs.readFileSync(path.join(root, f), 'utf8');
  } catch (e) {
    continue;
  }
  n++;
  for (const [nom, re] of SECRETS) {
    if (f == '.github/securite/audit.js') continue;
    const m = re.exec(s);
    if (m) {
      // prepare.js vérifie le format de la clé sans la contenir : son commentaire « untrusted comment: » est attendu.
      if (f.endsWith('prepare.js') && /untrusted comment/.test(m[0])) continue;
      add('grave', `${nom} possible dans ${f} (ligne ${s.slice(0, m.index).split('\n').length})`);
    }
  }
}
add('ok', `${n} fichiers texte analysés, ${suivis.length} fichiers suivis par Git.`);

// 3) Historique Git complet (clés supprimées depuis mais encore récupérables).
if (process.argv.includes('--historique')) {
  try {
    if (git('rev-parse --is-shallow-repository').trim() == 'true') add('attention', 'Historique incomplet (clone superficiel) : lancez « git fetch --unshallow » avant.');
    const h = git('log --all -p --no-color --no-ext-diff');
    const nb = git('rev-list --all --count').trim();
    let trouve = 0;
    for (const [nom, re] of SECRETS) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
      for (const m of h.matchAll(g)) {
        const ligne = h.slice(Math.max(0, h.lastIndexOf('\n', m.index) + 1), m.index + 60);
        if (/untrusted comment:/.test(m[0]) && /prepare\.js|test\(|L\[0\]|\/\^untrusted/.test(ligne)) continue;
        // Fichier du diff où se trouve la ligne : l'outil lui-même contient les motifs recherchés.
        const hd = h.lastIndexOf('\n+++ b/', m.index),
          fic = hd >= 0 ? h.slice(hd + 7, h.indexOf('\n', hd + 7)) : '';
        if (/^[-+]\s*\/\//.test(ligne) || fic == '.github/securite/audit.js') continue;
        trouve++;
        add('grave', `${nom} trouvé dans l'historique Git : « ${ligne.slice(0, 90)}… » — révoquez cette clé puis réécrivez l'historique.`);
      }
    }
    const anciens = git('log --all --name-only --pretty=format:').split('\n').filter((f) => f && FICHIERS.test(f));
    [...new Set(anciens)].forEach((f) => add('grave', `Fichier sensible présent dans l'historique Git : ${f}`));
    if (!trouve && !anciens.length) add('ok', `Historique Git : ${nb} commits analysés, aucun identifiant trouvé.`);
  } catch (e) {
    add('attention', 'Historique Git illisible : ' + e.message.split('\n')[0]);
  }
}

// 4) Protections du jeu et du site.
const lire = (f) => (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : '');
const jeu = lire('jeu.html'),
  site = lire('site/index.html'),
  app = lire('js/app.js');
jeu.includes('Content-Security-Policy') ? add('ok', 'jeu.html : politique de contenu (CSP) présente.') : add('grave', 'jeu.html : politique de contenu (CSP) absente.');
/http-equiv="Content-Security-Policy"/.test(site) ? add('ok', 'Site : politique de contenu (CSP) présente.') : add('grave', 'site/index.html : politique de contenu (CSP) absente.');
/function gfSafe\(/.test(app) && /gfSafe\(JSON\.parse\(d\.save\)\)/.test(app) ? add('ok', 'Import de sauvegarde : nettoyage anti-injection actif.') : add('grave', 'Import de sauvegarde : nettoyage anti-injection (gfSafe) absent.');
/f\.size > 8e6/.test(app) && /f\.size > 1e6/.test(app) ? add('ok', 'Imports de fichiers : taille et extension limitées.') : add('grave', 'Imports de fichiers : limite de taille absente.');
/function dbgOk\(/.test(app) && /dbgOk\(\) &&/.test(app) ? add('ok', 'Console de debug : verrouillée hors développement.') : add('grave', 'Console de debug : accessible à tous.');
const ev = (app.match(/\beval\(|document\.write\(/g) || []).length;
ev ? add('attention', `js/app.js : ${ev} appel(s) à eval/document.write.`) : add('ok', 'Aucun eval() ni document.write() dans le jeu.');
/origin!=location\.origin/.test(lire('sw.js')) ? add('ok', 'Service worker : ne met en cache que les fichiers du jeu.') : add('attention', 'sw.js : met en cache des fichiers d’autres sites.');

// 5) Application PC (Tauri) et compilation.
const cargo = lire('src-tauri/Cargo.toml'),
  prep = lire('src-tauri/prepare.js'),
  wf = lire('.github/workflows/application-pc.yml');
/devtools/.test(cargo) ? add('grave', 'Cargo.toml : les outils de développement (devtools) sont activés dans l’application.') : add('ok', 'Application PC : outils de développement désactivés.');
const perms = (prep.match(/perms(\.push\(|\s*=\s*\[)([^\]\)]*)/g) || []).join(' ');
/fs:|shell:|http:|core:window:allow-|opener:/.test(perms) ? add('grave', 'Application PC : permissions Tauri larges (fichiers, shell ou réseau).') : add('ok', 'Application PC : permissions Tauri minimales (affichage, mise à jour signée, redémarrage).');
/console\.(log|error)\([^;]*(\$\{\s*(key|pub)\b|\+\s*(key|pub)\b)/.test(prep) ? add('grave', 'prepare.js affiche une information tirée de la clé de signature.') : add('ok', 'Compilation : aucune information de clé affichée dans les journaux.');
/permissions:\s*\n\s*contents:\s*write/.test(wf) ? add('ok', 'Workflow Application PC : permissions GitHub explicites.') : add('attention', 'Workflow Application PC : permissions GitHub non précisées.');
/@[0-9a-f]{40}/.test(wf) ? add('ok', 'Actions GitHub épinglées par empreinte.') : add('attention', 'Actions GitHub épinglées par version (v4…) et non par empreinte : Dependabot les tiendra à jour.');
const gi = lire('.gitignore');
['*.key', '.env'].every((x) => gi.includes(x)) ? add('ok', '.gitignore : clés et fichiers .env exclus.') : add('attention', '.gitignore : ajoutez *.key et .env.');

// Rapport.
const t = { grave: '❌ GRAVE', attention: '⚠️  ATTENTION', ok: '✅ OK' };
console.log('\n=== Audit de sécurité — Galactik Manager ===\n');
for (const k of ['grave', 'attention', 'ok']) R[k].forEach((m) => console.log(`${t[k]}  ${m}`));
console.log(`\nBilan : ${R.grave.length} grave(s), ${R.attention.length} point(s) d'attention, ${R.ok.length} contrôle(s) réussi(s).\n`);
if (process.env.GITHUB_STEP_SUMMARY)
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Audit de sécurité\n\n${['grave', 'attention', 'ok'].flatMap((k) => R[k].map((m) => `- ${t[k]} ${m}`)).join('\n')}\n`);
process.exit(R.grave.length ? 1 : 0);
