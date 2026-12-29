# Instructions permanentes – maintenance du site yrpeinture31.com

## Règles
- Nom exact : **YR Peinture & Rénovation 31**. Ville : Frouzins (31270). Zone : Toulouse et environ 50 km.
- Ne jamais publier d'adresse de rue, de visage de client, de plaque d'immatriculation.
- Seulement de vraies photos de chantiers de l'entreprise (pas de photos génériques, pas d'images générées).
- Aucun avis, chiffre, assurance ou prestation inventé. Vérifier les avis à la source (fiche Google, AlloVoisins).
- Ne pas changer couleurs (bleu marine, orange, blanc), logo, tarifs, prestations, coordonnées ou mentions légales sans accord.
- Ne pas changer les URL des pages déjà indexées (sinon prévoir une redirection).
- Aucun mot de passe, jeton ou clé dans le dépôt (il est public).

## Publications : secours par Composio (règle de Yasen, 26/12/2026)
- Fiche Google : publiée par Metricool. Facebook et Instagram : par Meta (Meta Business Suite / API Meta).
- Quand Metricool ou Windsor n'a plus de publications gratuites : publier avec le connecteur **Composio**.
  Comptes branchés dans Composio : fiche Google, Instagram, Facebook, TikTok, YouTube.
- Facebook et Instagram : garder Meta. Composio seulement en secours.
- Avant de publier : vérifier que la publication n'est pas déjà partie ou programmée (Metricool, Meta, Windsor, et la liste des posts dans Composio). **Jamais de doublon.**
- **Aucune dépense sans l'accord de Yasen.**
- Détails : page Notion « Instructions pour Claude », partie « Publications : secours par Composio ».
- Exception décidée par Yasen le 29/12/2026 : les vidéos publicitaires de chantier partent sur Facebook et Instagram par Composio (pas besoin d'attendre une limite). Les publications photos ne changent pas. Toujours vérifier les doublons.

## Méthode pour toute modification
1. Branche de travail, jamais directement sur `main`.
2. Après ajout de photos : `node outils/optimiser-images.mjs`.
3. Tests : `node tests/refs.mjs` puis `npx playwright test` (doivent passer).
4. Fusion dans `main` et envoi : GitHub Pages publie en 1 à 2 minutes.
5. Vérification du site publié : `node tests/check-live.mjs` (attendre ~10 min de cache).
6. Noter la modification dans `CHANGELOG.md`.

## Pièges connus
- **GitHub Pages peut servir des fichiers vides** (vu le 13/12/2026 : 134 fichiers à 0 octet).
  Remède : republier (nouveau commit, ou `POST /repos/yrpeinture31/site-yrpeinture31/pages/builds`).
  La surveillance quotidienne le détecte et republie toute seule.
- GitHub Pages distingue majuscules et minuscules dans les noms de fichiers ; Windows non.
- Après une modification de `effects.css`, `effects.js`, `site.css` ou des scripts de devis, augmenter le `?v=` dans toutes les pages.
