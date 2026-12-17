// Tests fonctionnels : pages, images, carrousels, menus, boutons de contact, formulaires, mise en page.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const pages = fs.readdirSync('.').filter(f => f.endsWith('.html') && f !== 'merci.html' && f !== '404.html');
const isMobile = p => p.name !== 'ordinateur';
const ORIGIN = new URL(process.env.BASE_URL || 'http://localhost:8034/').origin;

async function open(page, url) {
  const errors = [];
  page.on('pageerror', e => errors.push('JS : ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|formsubmit|net::ERR_BLOCKED/i.test(m.text())) errors.push('console : ' + m.text()); });
  const bad = [];
  page.on('response', r => { const u = r.url(); if (!u.startsWith(ORIGIN)) return; if (r.status() >= 400) bad.push(`HTTP ${r.status()} ${u}`); else if (r.status() === 200 && r.headers()['content-length'] === '0') bad.push('fichier vide ' + u); });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { errors, bad };
}

for (const p of pages) {
  test(`page ${p} : chargement, images, mise en page`, async ({ page }, info) => {
    const { errors, bad } = await open(page, p);
    // fait défiler pour charger les images différées
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } });
    await page.waitForLoadState('networkidle');
    const broken = await page.evaluate(() => [...document.images].filter(i => !i.closest('.lb') && i.complete && i.naturalWidth === 0 && getComputedStyle(i).display !== 'none').map(i => i.getAttribute('src')));
    expect(broken, 'images cassées').toEqual([]);
    expect(bad, 'fichiers en erreur ou vides').toEqual([]);
    expect(errors, 'erreurs JavaScript').toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, 'défilement horizontal involontaire').toBeLessThanOrEqual(1);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.title()).toMatch(/YR Peinture/);
    if (p !== 'mentions-legales.html') {
      const logo = page.locator('header img').first();
      await expect(logo).toBeVisible();
      expect(await logo.evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
    }
  });
}

test('accueil : boutons de contact', async ({ page }, info) => {
  await open(page, '/');
  await expect(page.locator('a[href^="tel:+33647978146"]').first()).toBeAttached();
  await expect(page.locator('a[href^="https://wa.me/33647978146"]').first()).toBeAttached();
  await expect(page.locator('a[href^="mailto:contact@yrpeinture31.com"]').first()).toBeAttached();
  if (isMobile(info.project)) {
    const bar = page.locator('.mobile-bar');
    await expect(bar).toBeVisible();
    await expect(bar.locator('a[href^="tel:"]')).toBeVisible();
    await expect(bar.locator('.wa')).toBeVisible(); // WhatsApp intégré à la barre
    // rien ne doit flotter au-dessus du texte en haut de page
    const floating = await page.evaluate(() => [...document.querySelectorAll('.wa,.totop')].filter(e => { const s = getComputedStyle(e); return s.position === 'fixed' && s.visibility !== 'hidden' && +s.opacity > 0; }).length);
    expect(floating).toBe(0);
  }
});

test('accueil : menu', async ({ page }, info) => {
  await open(page, '/');
  if (isMobile(info.project)) {
    const burger = page.locator('.burger');
    await burger.click();
    await expect(page.locator('.menu')).toBeVisible();
    await expect(page.locator('.menu a[href="realisations.html"]').first()).toBeVisible();
  } else {
    await expect(page.locator('.menu a[href="realisations.html"]').first()).toBeVisible();
  }
});

test('carrousels : flèches et points', async ({ page }) => {
  await open(page, '/');
  const cars = page.locator('.car');
  const n = await cars.count();
  for (let i = 0; i < n; i++) {
    const car = cars.nth(i), track = car.locator('.car-track');
    await car.scrollIntoViewIfNeeded();
    const scrollable = await track.evaluate(t => t.scrollWidth > t.clientWidth + 4);
    if (!scrollable) continue;
    const before = await track.evaluate(t => t.scrollLeft);
    await car.locator('.car-next').click();
    await expect.poll(() => track.evaluate(t => t.scrollLeft)).toBeGreaterThan(before);
    const dots = car.locator('.car-dots button');
    if (await dots.count()) { const b = await dots.first().boundingBox(); expect(b.width).toBeGreaterThanOrEqual(24); }
  }
});

test('visionneuse photos : ouverture, suivante, fermeture', async ({ page }) => {
  await open(page, 'realisations.html');
  const img = page.locator('.gal img, .ba-grid img, .figs img, .photos img, .gallery img').first();
  if (!(await img.count())) test.skip();
  await img.scrollIntoViewIfNeeded(); await img.click();
  await expect(page.locator('.lb.open')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.lb.open')).toHaveCount(0);
});

test('formulaire de devis : champs obligatoires (sans envoi)', async ({ page }) => {
  await open(page, '/');
  const form = page.locator('form').first();
  await expect(form).toBeAttached();
  const action = await form.getAttribute('action');
  expect(action || '').toMatch(/formsubmit|merci|^$/);
  // on bloque tout envoi réel pendant le test
  await page.route('**/formsubmit.co/**', r => r.abort());
  const required = await form.locator('[required]').count();
  expect(required).toBeGreaterThan(0);
  const valid = await form.evaluate(f => f.checkValidity());
  expect(valid, 'un formulaire vide ne doit pas être valide').toBe(false);
});

test('page 404 personnalisée', async ({ page }) => {
  const r = await page.goto('page-inexistante-test.html');
  expect(r.status()).toBe(404);
  await expect(page.locator('a[href="index.html"], a[href="/"], a[href="https://www.yrpeinture31.com/"]').first()).toBeAttached();
});

test('référence visuelle : accueil', async ({ page }) => {
  test.skip(!process.env.VISUEL, 'comparaison visuelle seulement en surveillance');
  await open(page, '/');
  await expect(page).toHaveScreenshot('accueil.png', { fullPage: false });
});
