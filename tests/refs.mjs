// Vérifie que chaque fichier appelé par les pages existe, avec la bonne casse
// (GitHub Pages distingue majuscules et minuscules, pas Windows).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
const files = new Set(execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean));
const lower = new Map([...files].map(f => [f.toLowerCase(), f]));
const re = /(?:src|href|poster)\s*=\s*"([^"]+)"|srcset\s*=\s*"([^"]+)"|url\(\s*['"]?([^'")]+)/g;
const problems = [];
for (const f of [...files].filter(f => /\.(html|css|js)$/.test(f) && !/^(tests|outils|node_modules)\//.test(f))) {
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(re)) {
    const vals = m[1] ? [m[1]] : m[2] ? m[2].split(',').map(s => s.trim().split(/\s+/)[0]) : [m[3]];
    for (let v of vals) {
      v = v.split('#')[0].split('?')[0].replace('https://www.yrpeinture31.com/', '/');
      if (!v || /^(https?:|mailto:|tel:|data:|\/\/|javascript:)/.test(v)) continue;
      if (!/\.(jpe?g|png|webp|avif|gif|svg|css|js|html|ico|mp4|webm|xml|txt|pdf)$/i.test(v) && !v.endsWith('/')) continue;
      let p = v.startsWith('/') ? v.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(f), v));
      if (p === '' || p.endsWith('/')) p += 'index.html';
      if (files.has(p)) continue;
      problems.push(`${f} → ${v} ${lower.has(p.toLowerCase()) ? '(mauvaise casse : ' + lower.get(p.toLowerCase()) + ')' : '(fichier introuvable)'}`);
    }
  }
}
// fichiers vides dans le dépôt
for (const f of files) if (fs.existsSync(f) && fs.statSync(f).size === 0 && !/\.nojekyll$/.test(f)) problems.push(`${f} est vide`);
if (problems.length) { console.log([...new Set(problems)].join('\n')); process.exit(1); }
console.log(`OK : toutes les références existent (${files.size} fichiers).`);
