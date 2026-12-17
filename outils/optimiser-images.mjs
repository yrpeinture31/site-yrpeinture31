// Crée des versions WebP légères des photos (les originaux JPG sont conservés)
// puis ajoute srcset/sizes aux balises <img> et allège les images de bandeau.
// Usage : node outils/optimiser-images.mjs   (nécessite : npm i --no-save sharp)
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { start } from '../tests/serve.mjs';

const root = path.resolve('.');
const out = 'photos/webp';
fs.mkdirSync(out, { recursive: true });
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
const WIDTHS = [640, 960, 1280];

// 1. Photos utilisées
const used = new Set();
for (const p of pages) {
  const h = fs.readFileSync(p, 'utf8');
  for (const m of h.matchAll(/(?:src="|url\(['"]?)(photos\/[^"')?]+\.jpe?g)/gi)) used.add(m[1]);
}
const manifest = {};
for (const src of used) {
  const name = path.basename(src).replace(/\.jpe?g$/i, '');
  const meta = await sharp(src).metadata();
  const w0 = meta.autoOrient?.width ?? meta.width;
  manifest[src] = [];
  for (const w of WIDTHS) {
    const real = Math.min(w, w0);
    if (manifest[src].some(v => v.w === real)) continue;
    const file = `${out}/${name}-${w}.webp`;
    if (!fs.existsSync(file)) await sharp(src).rotate().resize({ width: real, withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(file);
    manifest[src].push({ file, w: real });
  }
}
console.log('photos converties :', Object.keys(manifest).length);

// 2. Mesure de la largeur réelle d'affichage de chaque image (téléphone et ordinateur)
const srv = await start(8032);
const browser = await chromium.launch();
async function measure(vw) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: 900 } });
  const res = {};
  for (const p of pages) {
    const page = await ctx.newPage();
    await page.goto('http://localhost:8032/' + p, { waitUntil: 'domcontentloaded' });
    res[p] = await page.evaluate(() => [...document.querySelectorAll('img')].filter(i => !i.closest('.lb')).map(i => ({ src: i.getAttribute('src'), w: Math.round(i.getBoundingClientRect().width) })));
    await page.close();
  }
  await ctx.close();
  return res;
}
const mob = await measure(390), desk = await measure(1366);
await browser.close(); srv.close();

// 3. Réécriture des pages
let changed = 0;
for (const p of pages) {
  let h = fs.readFileSync(p, 'utf8');
  let i = 0, mismatch = false;
  h = h.replace(/<img\b[^>]*>/gi, tag => {
    const k = i++;
    // on recalcule les versions déjà présentes (relance de l'outil)
    tag = tag.replace(/ srcset="photos\/webp\/[^"]*"/, '').replace(/ sizes="[^"]*"/, '');
    const src = (tag.match(/\ssrc="([^"]+)"/) || [])[1];
    if (!src || !manifest[src] || /\ssrcset=/.test(tag)) return tag;
    const m = mob[p][k], d = desk[p][k];
    if (!m || m.src !== src || !d || d.src !== src) { mismatch = true; return tag; }
    const vw = m.w > 0 ? Math.min(100, Math.ceil(m.w / 390 * 100)) : 100;
    const px = d.w > 0 ? d.w : 600;
    const set = manifest[src].map(v => `${v.file} ${v.w}w`).join(', ');
    changed++;
    return tag.replace(/\ssrc="[^"]+"/, ` src="${src}" srcset="${set}" sizes="(max-width: 860px) ${vw}vw, ${px}px"`)
      .replace(/<img\b(?![^>]*decoding=)/, '<img decoding="async"');
  });
  // bandeaux : image de fond en WebP + préchargement prioritaire
  h = h.replace(/url\((['"])(photos\/[^'"]+\.jpe?g)\1\)/g, (all, q, src) => {
    const v = manifest[src] && manifest[src][manifest[src].length - 1];
    if (!v) return all;
    return `url(${q}${v.file}${q})`;
  });
  const pre = (h.match(/url\(['"](photos\/webp\/[^'"]+)['"]\)/) || [])[1];
  if (pre && !h.includes(`rel="preload" as="image" href="${pre}"`)) h = h.replace(/(<link rel="stylesheet")/, `<link rel="preload" as="image" href="${pre}" fetchpriority="high">\n$1`);
  if (mismatch) console.log('attention, mesures incomplètes pour', p);
  fs.writeFileSync(p, h);
}
console.log('balises <img> enrichies :', changed);
