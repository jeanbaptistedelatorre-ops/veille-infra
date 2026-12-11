# Veille INFRA : consignes pour les assistants IA (Claude, ChatGPT, Gemini)

App de veille infrastructures Afrique pour la direction d'INFRAS (8 pays : CMR, CIV, SEN, MDG, KEN, RWA, GIN, COG).

- App : web app statique installable (PWA), servie par GitHub Pages depuis `main` (racine). Fichiers : `index.html` (toute l'app), `config.js` (URL Supabase + clé publique), `sw.js`, `manifest.webmanifest`, icônes et logo à la charte INFRAS.
- Données : Supabase, projet `veille-infra` (ref `mltbxgkjhxfyjfggwwpx`, eu-west-3). Schéma dans `supabase/schema.sql`, référentiel des 231 sources dans `supabase/seed_sources.sql`.
- Accès : depuis le 08/12, sur décision de Jean-Baptiste, lecture ouverte à toute personne qui a le lien (comme l'appli Espagne) : le rôle `anon` lit `items`, `digests`, `sources` ; personne n'écrit depuis l'app. La connexion par code email (table `allowed_emails`, fonction `is_allowed`) reste dans le code et la base, prête à être réactivée. Le dépôt est public : aucune clé secrète.
- Sélection (depuis le 11/12) : une étoile « Garder » sur chaque élément l'ajoute à la table `selection`, partagée par l'équipe et affichée dans l'onglet « Sélection ». C'est la seule écriture depuis l'app : elle passe par la fonction `toggle_selection()`, qui vérifie un code d'équipe (empreinte dans `private.team_code`, jamais dans ce dépôt). SQL : `supabase/2026-12-11_selection.sql`.
- Remplissage : une tâche planifiée Claude, chaque matin, suit `docs/tache-quotidienne.md` et écrit dans `items`, `digests` et la santé des `sources`. L'app n'écrit dans aucune de ces tables.
- Rotation : une seconde tâche planifiée, du lundi au samedi à 13 h 23 (Abidjan), suit `docs/tache-rotation.md` : elle lit chaque semaine les sources `wave` 3 (un lot par jour, `id % 5`) et 4 (le samedi), écrit dans `items` et met à jour `access`, `wave`, `note` et la santé des `sources`. Elle n'écrit jamais la synthèse.
- Types d'éléments (`items.kind`) : `ao`, `actu`, `concurrent`, et depuis le 08/12 `contexte` (infos générales majeures par pays : politique, sécurité, économie, bailleurs ; rares, affichées dans un bandeau « Contexte pays » distinct).
- Charte : Laterite #952822, Sable #F9D592, Brique #6B1A14, Argile #A8442D, Ocre #C49A3C, Pierre claire #F5F1EB, Bitume #2A2320 ; Barlow Condensed (titres), Source Sans 3 (texte).
- Dossier de réflexion (sources, automatisation) : sur le Mac de Jean-Baptiste, `INFRA/01_FRA_Inframan/App-Veille-INFRA/` (son propre AGENTS.md).
- Règles : français partout ; ne jamais inventer un avis, une date ou une URL ; ne pas modifier le schéma sans mettre à jour `supabase/schema.sql`.

## Tri quotidien

Lire [docs/tri-quotidien.md](docs/tri-quotidien.md). `tri-core.js`, `tri-ui.js` et `tri.css` sont raccordés à l’index et au contrat de sélection par code d’équipe. Les choix sont personnels au navigateur (`device`), pas à une identité vérifiée. Garder ajoute seulement ; Passer et Annuler ne retirent jamais une sélection collective. Le transfert au Go/No-Go reste explicitement simulé. Ne pas mélanger cette branche avec les travaux Auth/RLS reportés. Tests sans services réels : `npm test` et `npm run test:browser`, aperçu `python3 preview-local.py 8768`.
