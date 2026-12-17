// Audit visuel et technique : toutes les pages, plusieurs largeurs d'écran.
// Usage : node tests/audit.mjs [baseURL] [dossierCaptures]
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { start } from './serve.mjs';
const base = process.argv[2] || 'local';
const outDir = process.argv[3] || 'rapports/tmp/audit';
const widths = (process.env.WIDTHS || '320,360,375,390,412,430,768,1024,1366,1920').split(',').map(Number);
const root = path.resolve('.');
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
let srv, url = base;
if (base === 'local') { srv = await start(8033); url = 'http://localhost:8033/'; }
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const issues = [];
const add = (sev, page, w, msg) => issues.push({ sev, page, w, msg });
for (const w of widths) {
  const mobile = w < 768;
  const ctx = await browser.newContext({ viewport: { width: w, height: mobile ? 800 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, userAgent: mobile ? devices['Pixel 7'].userAgent : undefined });
  for (const p of pages) {
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error') add('P2', p, w, 'console: ' + m.text().slice(0, 160)); });
    page.on('pageerror', e => add('P1', p, w, 'JS: ' + e.message.slice(0, 160)));
    page.on('requestfailed', r => { if (!/google-analytics|googletagmanager|formsubmit/.test(r.url())) add('P1', p, w, 'requête échouée: ' + r.url()); });
    page.on('response', r => { const s = r.status(); if (s >= 400 && r.url().startsWith(url)) add('P1', p, w, `HTTP ${s}: ${r.url()}`); if (s === 200 && r.url().startsWith(url) && r.headers()['content-length'] === '0') add('P0', p, w, 'fichier vide (0 octet): ' + r.url()); });
    const resp = await page.goto(url + p, { waitUntil: 'networkidle', timeout: 45000 }).catch(e => { add('P0', p, w, 'chargement impossible: ' + e.message.slice(0, 100)); });
    if (!resp) { await page.close(); continue; }
    // force le chargement des images différées
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await page.waitForLoadState('networkidle').catch(() => {});
    const r = await page.evaluate(() => {
      const out = [];
      const vw = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > vw + 1) {
        const wide = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.right > vw + 1 && b.width > 0 && getComputedStyle(e).position !== 'fixed' && !e.closest('.car-track,.lb'); }).slice(0, 3).map(e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
        out.push(['P2', `défilement horizontal: ${document.documentElement.scrollWidth}px > ${vw}px (${wide.join(', ')})`]);
      }
      for (const img of document.images) {
        if (img.closest('.lb')) continue;
        if (img.complete && img.naturalWidth === 0) out.push(['P1', 'image cassée: ' + img.getAttribute('src')]);
        if (!img.hasAttribute('alt')) out.push(['P2', 'image sans alt: ' + img.getAttribute('src')]);
        const b = img.getBoundingClientRect();
        if (img.naturalWidth && b.width > 40 && b.height > 40) {
          const rn = img.naturalWidth / img.naturalHeight, rb = b.width / b.height, fit = getComputedStyle(img).objectFit;
          if (fit !== 'cover' && fit !== 'contain' && Math.abs(rn - rb) / rn > 0.08) out.push(['P2', `image déformée: ${img.getAttribute('src')} (${rn.toFixed(2)} vs ${rb.toFixed(2)})`]);
        }
      }
      // bloc vide : figure/carte de grande taille sans contenu visible
      // texte coupé : éléments texte qui débordent de leur boîte
      for (const e of document.querySelectorAll('h1,h2,h3,p,a.btn,button,li,span.badge')) {
        const cs = getComputedStyle(e);
        if (cs.overflow === 'hidden' && e.scrollWidth > e.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && e.clientWidth > 0) out.push(['P2', 'texte coupé: ' + e.tagName + ' « ' + e.textContent.trim().slice(0, 40) + ' »']);
      }
      // boutons trop petits sur mobile
      if (vw < 768) for (const e of document.querySelectorAll('a,button')) { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); if (b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && (b.height < 24 || b.width < 24) && !e.closest('p,li,.lb,footer,nav') && e.textContent.trim().length < 3 && !e.closest('.car-dots')) out.push(['P3', `zone tactile petite (${Math.round(b.width)}x${Math.round(b.height)}): ${e.outerHTML.slice(0, 70)}`]); }
      return out;
    });
    for (const [s, m] of r) add(s, p, w, m);
    if ([360, 390, 768, 1366].includes(w)) await page.screenshot({ path: path.join(outDir, `${p.replace(/\W+/g, '_')}-${w}.png`), fullPage: true }).catch(() => {});
    await page.close();
  }
  await ctx.close();
}
await browser.close(); if (srv) srv.close();
// regroupe
const g = new Map();
for (const i of issues) { const k = i.sev + ' | ' + i.page + ' | ' + i.msg; if (!g.has(k)) g.set(k, []); g.get(k).push(i.w); }
const lines = [...g.entries()].sort().map(([k, ws]) => k + '  [' + [...new Set(ws)].join(',') + ']');
fs.writeFileSync(path.join(outDir, 'issues.txt'), lines.join('\n'));
const cnt = {}; for (const k of g.keys()) cnt[k.slice(0, 2)] = (cnt[k.slice(0, 2)] || 0) + 1;
console.log('pages', pages.length, 'largeurs', widths.length, 'problèmes uniques', g.size, JSON.stringify(cnt));
