// Contrôle d'intégrité du site publié (sans navigateur).
// - chaque fichier du dépôt utile au site doit être servi en entier (200, bonne taille) ;
// - pages du sitemap, robots.txt, sitemap.xml, certificat HTTPS, liens externes.
// Usage : node tests/check-live.mjs [https://www.yrpeinture31.com/]
// Code de sortie : 0 = OK, 1 = problème critique (fichiers vides/manquants, site HS, certificat).
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { execSync } from 'node:child_process';

const base = (process.argv[2] || process.env.SITE_URL || 'https://www.yrpeinture31.com/').replace(/\/?$/, '/');
const host = new URL(base).hostname;
const critical = [], warnings = [], infos = [];
const IGNORE = /^(\.|node_modules\/|tests\/|outils\/|rapports\/|package(-lock)?\.json$|README\.md$|CLAUDE\.md$|AUDIT_SITE\.md$|CHANGELOG\.md$|MAINTENANCE\.md$|playwright\.config)/;

// Fichiers publiés = fichiers suivis par git, hors outils
const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(f => f && !IGNORE.test(f));

async function get(url, method = 'GET', tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': 'yrpeinture31-surveillance/1.0', 'cache-control': 'no-cache' } });
      if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 1500 * (i + 1))); continue; }
      const buf = method === 'GET' ? Buffer.from(await r.arrayBuffer()) : Buffer.alloc(0);
      return { status: r.status, size: buf.length, buf, headers: r.headers };
    } catch (e) { if (i === tries - 1) return { status: 0, size: 0, error: e.message }; await new Promise(s => setTimeout(s, 1500)); }
  }
  return { status: 503, size: 0 };
}

async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

// 1. Intégrité de chaque fichier publié
const empty = [], wrong = [], missing = [];
await pool(files, 8, async f => {
  const local = fs.statSync(f).size;
  const r = await get(base + f.split('/').map(encodeURIComponent).join('/'));
  if (r.status !== 200) missing.push(`${f} (HTTP ${r.status})`);
  else if (r.size === 0 && local > 0) empty.push(f);
  else if (r.size !== local && !/\.(html|css|js|xml|txt|md)$/.test(f)) wrong.push(`${f} (${r.size} au lieu de ${local} octets)`);
  else if (r.size !== local && Math.abs(r.size - local) > local * 0.05) wrong.push(`${f} (${r.size} au lieu de ${local} octets)`);
});
if (empty.length) critical.push(`${empty.length} fichier(s) servi(s) VIDES par GitHub Pages : ${empty.slice(0, 15).join(', ')}${empty.length > 15 ? '…' : ''}`);
if (missing.length) critical.push(`${missing.length} fichier(s) introuvable(s) : ${missing.slice(0, 15).join(', ')}`);
if (wrong.length) warnings.push(`${wrong.length} fichier(s) de taille différente (déploiement pas à jour ?) : ${wrong.slice(0, 10).join(', ')}`);
infos.push(`${files.length} fichiers publiés vérifiés`);

// 2. Accueil, robots, sitemap
const home = await get(base);
if (home.status !== 200 || home.size < 5000) critical.push(`Accueil indisponible ou vide (HTTP ${home.status}, ${home.size} octets)`);
const robots = await get(base + 'robots.txt');
if (robots.status !== 200 || !/Sitemap:/i.test(robots.buf?.toString() || '')) warnings.push('robots.txt absent ou sans ligne Sitemap');
const sm = await get(base + 'sitemap.xml');
const locs = [...(sm.buf?.toString() || '').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (sm.status !== 200 || !locs.length) critical.push('sitemap.xml absent ou vide');
for (const u of locs) {
  const r = await get(u.replace('https://www.yrpeinture31.com/', base));
  if (r.status !== 200 || r.size < 2000) critical.push(`Page du sitemap en erreur : ${u} (HTTP ${r.status}, ${r.size} octets)`);
}
infos.push(`${locs.length} pages du sitemap vérifiées`);
// toutes les pages HTML du dépôt doivent être dans le sitemap (sauf pages techniques)
const htmlPages = files.filter(f => f.endsWith('.html') && !/^(404|merci|accueil\/index|mentions-legales)\.html$/.test(f));
const inSm = new Set(locs.map(u => new URL(u).pathname.replace(/^\//, '') || 'index.html'));
const notInSm = htmlPages.filter(f => !inSm.has(f));
if (notInSm.length) warnings.push(`Pages absentes du sitemap : ${notInSm.join(', ')}`);

// 3. Page 404 et redirection http -> https
const r404 = await get(base + 'page-qui-n-existe-pas-' + Date.now());
if (r404.status !== 404) warnings.push(`La page d'erreur renvoie ${r404.status} au lieu de 404`);
const http = await fetch(base.replace('https:', 'http:'), { redirect: 'manual' }).catch(() => null);
if (http && !(http.status >= 300 && http.status < 400 && /^https:/.test(http.headers.get('location') || ''))) warnings.push('http:// ne redirige pas vers https://');

// 4. Certificat HTTPS
await new Promise(res => {
  const s = tls.connect(443, host, { servername: host }, () => {
    const c = s.getPeerCertificate(); const days = Math.round((new Date(c.valid_to) - Date.now()) / 864e5);
    if (!s.authorized) critical.push('Certificat HTTPS invalide : ' + s.authorizationError);
    else if (days < 14) critical.push(`Certificat HTTPS expire dans ${days} jours`);
    else infos.push(`Certificat HTTPS valide encore ${days} jours`);
    s.end(); res();
  });
  s.on('error', e => { critical.push('Connexion HTTPS impossible : ' + e.message); res(); });
});

// 5. Liens externes (avertissement seulement : certains sites bloquent les robots)
const ext = new Set();
for (const f of files.filter(f => f.endsWith('.html'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/href="(https?:\/\/(?!www\.yrpeinture31\.com|fonts\.)[^"#]+)"/g)) ext.add(m[1]);
await pool([...ext], 4, async u => {
  const r = await get(u, 'GET', 2);
  if (r.status === 404 || r.status === 410 || r.status === 0) warnings.push(`Lien externe cassé : ${u} (HTTP ${r.status})`);
});
infos.push(`${ext.size} liens externes testés`);

// 6. Fichiers sensibles qui ne doivent pas être publics
for (const f of files) {
  if (/\.(env|pem|key|p12|sql|bak|zip)$/i.test(f) || /(^|\/)(secrets?|credentials?)\b/i.test(f)) critical.push('Fichier sensible publié : ' + f);
}
for (const f of files.filter(f => /\.(html|js|css|txt|xml|json)$/.test(f))) {
  const t = fs.readFileSync(f, 'utf8');
  if (/(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(t)) critical.push('Clé ou jeton secret trouvé dans ' + f);
}

const result = { date: new Date().toISOString(), base, ok: critical.length === 0, critical, warnings, infos, emptyFiles: empty };
fs.mkdirSync('rapports/tmp', { recursive: true });
fs.writeFileSync('rapports/tmp/check-live.json', JSON.stringify(result, null, 2));
console.log(`== Contrôle de ${base} : ${result.ok ? 'OK' : 'PROBLÈME CRITIQUE'}`);
for (const c of critical) console.log('❌ ' + c);
for (const w of warnings) console.log('⚠️ ' + w);
for (const i of infos) console.log('✅ ' + i);
process.exit(result.ok ? 0 : 1);
