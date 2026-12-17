// Petit serveur local pour tester le site comme GitHub Pages (sensible à la casse).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 8031);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain', '.mp4': 'video/mp4', '.json': 'application/json' };
function exactExists(p) { // vérifie la casse exacte, comme sur GitHub Pages
  const rel = path.relative(root, p).split(path.sep).filter(Boolean); let cur = root;
  for (const part of rel) { if (!fs.existsSync(cur) || !fs.readdirSync(cur).includes(part)) return false; cur = path.join(cur, part); }
  return true;
}
export function start(p = port) {
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = path.join(root, u);
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (exactExists(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!exactExists(f) && exactExists(f + '.html')) f += '.html';
    if (!exactExists(f) || u.includes('/node_modules/') || u.includes('/.git')) {
      res.writeHead(404, { 'content-type': types['.html'] }); return res.end(fs.readFileSync(path.join(root, '404.html')));
    }
    res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(p, () => r(srv)));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) start().then(() => console.log('http://localhost:' + port));
