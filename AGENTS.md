# Veille INFRA : consignes pour les assistants IA (Claude, ChatGPT, Gemini)

App de veille infrastructures Afrique pour la direction d'INFRAS (8 pays : CMR, CIV, SEN, MDG, KEN, RWA, GIN, COG).

- App : web app statique installable (PWA), servie par GitHub Pages depuis `main` (racine). Fichiers : `index.html` (toute l'app), `config.js` (URL Supabase + clé publique), `sw.js`, `manifest.webmanifest`, icônes et logo à la charte INFRAS.
- Données : Supabase, projet `veille-infra` (ref `mltbxgkjhxfyjfggwwpx`, eu-west-3). Schéma dans `supabase/schema.sql`, référentiel des 231 sources dans `supabase/seed_sources.sql`.
- Accès : connexion par code à 6 chiffres reçu par email ; lecture autorisée seulement aux emails de `public.allowed_emails` (RLS). Le dépôt est public : n'y mettre aucune donnée de veille, aucun email de l'équipe, aucune clé secrète. La clé de `config.js` est publique par nature.
- Remplissage : une tâche planifiée Claude, chaque matin, suit `docs/tache-quotidienne.md` et écrit dans `items`, `digests` et la santé des `sources`. L'app n'écrit jamais.
- Charte : Laterite #952822, Sable #F9D592, Brique #6B1A14, Argile #A8442D, Ocre #C49A3C, Pierre claire #F5F1EB, Bitume #2A2320 ; Barlow Condensed (titres), Source Sans 3 (texte).
- Dossier de réflexion (sources, automatisation) : sur le Mac de Jean-Baptiste, `INFRA/01_FRA_Inframan/App-Veille-INFRA/` (son propre AGENTS.md).
- Règles : français partout ; ne jamais inventer un avis, une date ou une URL ; ne pas modifier le schéma sans mettre à jour `supabase/schema.sql`.
