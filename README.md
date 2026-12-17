# Site YR Peinture & Rénovation 31

Site vitrine de **YR Peinture & Rénovation 31** (Frouzins, 31270) : https://www.yrpeinture31.com/

## Fonctionnement
- Site statique (HTML, CSS, JavaScript), sans outil de construction.
- Publié par **GitHub Pages** depuis la branche `main` (fichier `CNAME` = `www.yrpeinture31.com`, `.nojekyll` présent).
- Formulaire de devis : FormSubmit (`devis-form.js`) vers l'adresse de contact.

## Organisation
| Élément | Rôle |
|---|---|
| `*.html` | pages du site (accueil, prestations, réalisations, conseils, à propos, mentions légales) |
| `site.css`, `effects.css` | styles communs (`index.html` a aussi ses styles intégrés) |
| `effects.js` | en-tête, bouton haut de page, visionneuse photos, carrousels, filtres, WhatsApp dans la barre mobile |
| `devis-form.js`, `mesure-devis.js` | formulaire de devis |
| `photos/` | photos originales des chantiers (JPG, conservées) |
| `photos/webp/` | versions légères WebP (640 et 1280 px), générées par `outils/optimiser-images.mjs` |
| `reseaux/` | photos préparées pour la fiche Google et les réseaux (non affichées sur le site) |
| `tests/` | tests automatiques (Playwright) et contrôle du site publié |
| `.github/workflows/` | tests avant publication et surveillance quotidienne |

## Commandes utiles
```
npm ci                         # installe les outils de test
npx playwright install chromium
npm run serve                  # site en local sur http://localhost:8031
npx playwright test            # tests navigateur sur la copie locale
node tests/refs.mjs            # vérifie que chaque fichier appelé existe (casse comprise)
node tests/check-live.mjs      # contrôle le site publié
node outils/optimiser-images.mjs   # après ajout de photos (npm i --no-save sharp)
```

Voir aussi : `MAINTENANCE.md`, `AUDIT_SITE.md`, `CHANGELOG.md`, `CLAUDE.md`.
