// Prépare le jeu pour l'application PC (lancé par GitHub Actions avant la compilation).
// 1) Copie les fichiers du jeu dans dist/ (sans sw.js : pas de service worker dans l'application).
// 2) Reporte la version du jeu (version.json) dans tauri.conf.json.
//    Le format du jeu (1.51.1.9) a 4 nombres ; l'installateur en veut 3 : 1.51.1.9 -> 1.51.1009.
// 3) Active la mise à jour automatique si la clé de signature est configurée
//    (secrets TAURI_SIGNING_PRIVATE_KEY et TAURI_UPDATER_PUBKEY du dépôt).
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
const key = (process.env.TAURI_SIGNING_PRIVATE_KEY || '').trim(),
  pub = (process.env.TAURI_UPDATER_PUBKEY || '').trim(),
  up = !!(key && pub);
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
