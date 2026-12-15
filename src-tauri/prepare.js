// Prépare le jeu pour l’application PC (lancé par GitHub Actions avant la compilation).
// 1) Copie les fichiers du jeu dans dist/ (sans sw.js : pas de service worker dans l'application).
// 2) Reporte la version du jeu (version.json) dans tauri.conf.json.
//    Le format du jeu (1.51.1.9) a 4 nombres ; l'installateur en veut 3 : 1.51.1.9 -> 1.51.1009.
// 3) Active la mise à jour automatique si la clé de signature est configurée
//    (secrets TAURI_SIGNING_PRIVATE_KEY, TAURI_SIGNING_PRIVATE_KEY_PASSWORD et TAURI_UPDATER_PUBKEY du dépôt).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const KEEP = ['jeu.html', 'version.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'css', 'js', 'img', 'mods', 'music'];
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const f of KEEP) {
  const s = path.join(root, f);
  if (fs.existsSync(s)) fs.cpSync(s, path.join(dist, f), { recursive: true });
}
// Dans l'application, la page du jeu (jeu.html) devient la page d'accueil.
fs.renameSync(path.join(dist, 'jeu.html'), path.join(dist, 'index.html'));
const gv = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version;
const p = gv.split('.').map(Number);
const sv = `${p[0] || 0}.${p[1] || 0}.${(p[2] || 0) * 1000 + (p[3] || 0)}`;
const cf = path.join(__dirname, 'tauri.conf.json');
const c = JSON.parse(fs.readFileSync(cf, 'utf8'));
c.version = sv;
c.app.withGlobalTauri = true;
// Les clés sont du base64 sur une ligne : on retire espaces, retours à la ligne et guillemets
// collés par erreur dans les secrets GitHub.
const clean = (x) => String(x || '').replace(/[\s"']/g, '');
const key = clean(process.env.GFM_KEY),
  pub = clean(process.env.GFM_PUBKEY),
  up = !!(key && pub);
// Vérification de la clé privée (sans jamais l'afficher) : base64 d'un texte minisign
// « untrusted comment: … » suivi d'une ligne base64.
if (up) {
  const t = Buffer.from(key, 'base64').toString('utf8'),
    L = t.split(/\r?\n/).filter(Boolean),
    ok = /^untrusted comment:/.test(L[0] || '') && L[1] && L[1].length % 4 == 0 && /^[A-Za-z0-9+/=]+$/.test(L[1]);
  console.error(`Clé privée : ${key.length} caractères, ${L.length} ligne(s) décodée(s), en-tête « ${(L[0] || '').slice(0, 45)} », ligne 2 : ${L[1] ? L[1].length : 0} caractères.`);
  console.error(`Clé publique : ${pub.length} caractères, en-tête « ${Buffer.from(pub, 'base64').toString('utf8').split(/\r?\n/)[0].slice(0, 45)} ».`);
  if (!ok) {
    console.error('ERREUR : le secret TAURI_SIGNING_PRIVATE_KEY ne contient pas une clé privée Tauri complète. Recopiez tout le contenu du fichier galactik-manager.key.');
    process.exit(1);
  }
}
if (up && process.env.GITHUB_ENV) {
  fs.appendFileSync(process.env.GITHUB_ENV, `TAURI_SIGNING_PRIVATE_KEY=${key}\n`);
  fs.appendFileSync(process.env.GITHUB_ENV, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD=${String(process.env.GFM_KEY_PASSWORD || '').replace(/[\r\n]+$/, '')}\n`);
}
const perms = ['core:default'];
if (up) {
  c.bundle.createUpdaterArtifacts = true;
  c.plugins = {
    updater: {
      pubkey: pub,
      endpoints: ['https://github.com/Yusuma/Galactik-Football-Manager/releases/latest/download/latest.json'],
      windows: { installMode: 'passive' },
    },
  };
  perms.push('updater:default', 'process:allow-restart');
} else {
  delete c.bundle.createUpdaterArtifacts;
  delete c.plugins;
}
fs.writeFileSync(cf, JSON.stringify(c, null, 2));
fs.mkdirSync(path.join(__dirname, 'capabilities'), { recursive: true });
fs.writeFileSync(
  path.join(__dirname, 'capabilities', 'default.json'),
  JSON.stringify({ identifier: 'default', description: 'Fenêtre du jeu', windows: ['main'], permissions: perms }, null, 2),
);
console.log('gv=' + gv);
console.log('sv=' + sv);
console.log('feat=' + (up ? '--features updater' : ''));
console.error(up ? 'Mise à jour automatique : ACTIVÉE' : 'Mise à jour automatique : désactivée (clé de signature absente des secrets du dépôt)');
