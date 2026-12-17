# Audit du site – 17/12/2026

Périmètre : 19 pages HTML + page de redirection `accueil/`, 367 fichiers publiés, 289 photos affichées (293 converties en WebP), 10 largeurs d'écran testées (320, 360, 375, 390, 412, 430, 768, 1024, 1366, 1920 px), téléphone Android, iPhone (moteur Chromium) et ordinateur.

Outils réellement utilisés : `curl`, script de contrôle des fichiers publiés, Playwright (Chromium), Lighthouse 12 (Chrome installé), analyse HTML/CSS/JS. PageSpeed Insights : quota public dépassé le 17/12, non utilisé. Safari, Firefox et Edge réels : non testés (seulement émulation iPhone sous Chromium).

## Problèmes détectés

| Priorité | Problème | Cause | État |
|---|---|---|---|
| **P0** | Photos absentes, logo cassé, cases vides, carrousels et visionneuse inactifs, pages blanches (à propos, réalisations, conseils…) | **GitHub Pages servait 134 fichiers sur 367 à 0 octet** (pages, photos, `effects.js`, `site.css`, logo, `sitemap.xml`), au hasard selon les requêtes, depuis la publication du 13/12/2026. Le code du dépôt était sain. | Corrigé par republication + version des fichiers CSS/JS augmentée ; surveillance avec republication automatique |
| P2 | Boutons WhatsApp et « haut de page » flottant sur le texte (téléphone) | Deux boutons ronds empilés à droite au-dessus de la barre « Appeler / Devis » | Corrigé : WhatsApp intégré à la barre du bas, bouton haut de page plus petit |
| P2 | Défilement horizontal sur les mentions légales (≤ 390 px) | Tableau trop large, en-tête trop large à 320 px | Corrigé |
| P2 | Pages lourdes (63 Mo de JPG, LCP simulé 7 à 8 s) | Photos 1600 px envoyées à tous les écrans | Corrigé : WebP 640/1280 px + `srcset`/`sizes` mesurés page par page, bandeaux en WebP préchargés ; originaux conservés |
| P2 | Police Google bloquante (≈ 1,5 s) | Feuille de style externe chargée avant l'affichage | Corrigé : chargement non bloquant (`display=swap`) |
| P3 | Accessibilité : étoiles d'avis (aria), champ anti-spam sans libellé, points des carrousels de 10 px, titres h4 après h2 | — | Corrigé |
| P3 | Dates du sitemap anciennes | — | Mises à jour |

## Non modifié – décision nécessaire
- **Contraste de l'orange** : texte blanc sur orange `#EE570A` = 3,5:1 (WCAG AA demande 4,5:1 pour le texte normal). Un orange un peu plus foncé (`#C44707` = 4,9:1) réglerait le problème, mais c'est un changement de couleur de la marque : à valider par le propriétaire.
- **Navigateurs réels** Safari iPhone, Firefox, Edge : à tester sur appareil.

## Points vérifiés sans problème
HTTPS valide (73 jours restants au 17/12), redirection vers https, `robots.txt`, `sitemap.xml` (16 pages), balise canonical sur toutes les pages, 1 seul H1 par page, titres et descriptions uniques, Open Graph, données structurées JSON-LD valides, nom « YR Peinture & Rénovation 31 » cohérent, pas d'adresse de rue publiée, aucun fichier sensible ni clé secrète, tous les fichiers appelés existent avec la bonne casse, aucune erreur JavaScript en local, formulaire avec champs obligatoires et anti-spam.

## Mesures (Lighthouse téléphone)
| Page | Avant | Après (copie locale, sans compression) |
|---|---|---|
| Accueil (site publié, partiellement vide) | Perf 89 · Access. 84 · BP 100 · SEO 100 · LCP 3,0 s | Access. 95 · BP 100 · SEO 100 (perf. non mesurable en local) |
| Réalisations (local) | Perf 68 · Access. 91 · LCP 8,1 s | Perf 70 · Access. 95 · LCP 6,3 s |
| Peinture intérieure (local) | Perf 72 · Access. 90 · LCP 7,1 s | Perf 77 · Access. 94 · LCP 5,2 s |

Les mesures locales sont pénalisées (serveur sans compression ni HTTP/2). Les mesures du site publié après correction figurent dans `CHANGELOG.md` et dans les rapports quotidiens.
