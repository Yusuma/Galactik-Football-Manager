// Prépare le jeu pour l'application PC (lancé par GitHub Actions avant la compilation).
// 1) Copie les fichiers du jeu dans dist/ (sans sw.js : pas de service worker dans l'application).
// 2) Reporte la version du jeu (version.json) dans tauri.conf.json.
//    Le format du jeu (1.51.0.5) a 4 nombres ; l'installateur en veut 3 : 1.51.0.5 -> 1.51.5.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const KEEP = ['index.html', 'version.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'css', 'js', 'img', 'mods', 'music'];
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const f of KEEP) {
  const s = path.join(root, f);
  if (fs.existsSync(s)) fs.cpSync(s, path.join(dist, f), { recursive: true });
}
const gv = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version;
const p = gv.split('.').map(Number);
const sv = `${p[0] || 0}.${p[1] || 0}.${(p[2] || 0) * 1000 + (p[3] || 0)}`;
const cf = path.join(__dirname, 'tauri.conf.json');
const c = JSON.parse(fs.readFileSync(cf, 'utf8'));
c.version = sv;
fs.writeFileSync(cf, JSON.stringify(c, null, 2));
console.log('gv=' + gv);
console.log('sv=' + sv);
