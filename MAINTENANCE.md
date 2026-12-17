# Maintenance et surveillance du site

## Surveillance automatique (GitHub Actions)
Fichier : `.github/workflows/surveillance.yml` – onglet **Actions › Surveillance du site** du dépôt.

**Quand ?** Tous les jours à 7 h 07 (heure de Paris, été comme hiver), après chaque publication GitHub Pages, et à la demande (bouton « Run workflow »). Fonctionne ordinateur éteint.

**Ce qui est vérifié**
1. `tests/check-live.mjs` : chaque fichier du site est servi en entier (aucun fichier vide ou manquant), accueil, pages du sitemap, `robots.txt`, `sitemap.xml`, page 404, redirection http→https, certificat HTTPS (alerte à moins de 14 jours), liens externes, fichiers sensibles et clés secrètes.
2. `tests/site.spec.mjs` (Playwright, téléphone Android, iPhone, ordinateur) : chaque page se charge sans erreur JavaScript, aucune image cassée, pas de défilement horizontal, logo visible, un seul titre H1, boutons Appeler / WhatsApp / e-mail, barre mobile, menu, carrousels (flèches et points), visionneuse photos, formulaire de devis (champs obligatoires, **sans envoi**), page 404, comparaison visuelle de l'accueil.
3. Lighthouse (téléphone, accueil) : performance, accessibilité, bonnes pratiques, SEO.
4. `npm audit` : dépendances des outils de test.

**Réparation automatique** : si des fichiers sont servis vides, la surveillance relance la publication GitHub Pages, attend la fin du cache, revérifie (2 essais maximum). Aucune autre modification automatique du site : le reste est signalé.

**Rapports** : résumé dans chaque exécution (onglet Actions), archive dans la branche `surveillance` (`rapports/AAAA-MM-JJ_HHhMM.md` et `journal.md`), captures en pièce jointe 30 jours.

**Alerte** : en cas de problème critique, un ticket « 🚨 Alerte site » est ouvert (GitHub envoie un e-mail) et l'exécution échoue (second e-mail). Le ticket se ferme tout seul quand tout refonctionne.

## Tests avant publication
`.github/workflows/tests.yml` : à chaque envoi sur `main` ou demande de fusion, vérification des fichiers et tests navigateur sur la copie du dépôt.

## Revenir en arrière
- Étiquette de sauvegarde avant les réparations du 17/12/2026 : `sauvegarde-avant-reparation-2026-12-17`.
- Annuler un envoi : `git revert <commit>` puis `git push` (GitHub Pages republie l'ancienne version).
- Copie complète hors GitHub : `Documents\Sites\sauvegardes\site-yrpeinture31-2026-12-17.bundle` sur le PC.

## Références visuelles
Créées automatiquement à la première surveillance. Après un changement volontaire de l'accueil, l'écart visuel est signalé en « À surveiller » (pas en alerte). Pour repartir d'une nouvelle référence : supprimer `reference.tar.gz` dans la branche `surveillance`.
