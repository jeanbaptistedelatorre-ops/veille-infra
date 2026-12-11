# Veille INFRA : consignes pour les assistants IA (Claude, ChatGPT, Gemini)

App de veille infrastructures Afrique pour la direction d'INFRAS (8 pays : CMR, CIV, SEN, MDG, KEN, RWA, GIN, COG).

- App : web app statique installable (PWA), servie par GitHub Pages depuis `main` (racine). Fichiers : `index.html` (toute l'app), `config.js` (URL Supabase + clé publique), `sw.js`, `manifest.webmanifest`, icônes et logo à la charte INFRAS.
- Données : Supabase, projet `veille-infra` (ref `mltbxgkjhxfyjfggwwpx`, eu-west-3). Schéma dans `supabase/schema.sql`, référentiel des 231 sources dans `supabase/seed_sources.sql`.
- Accès : depuis le 08/12, sur décision de Jean-Baptiste, lecture ouverte à toute personne qui a le lien (comme l'appli Espagne) : le rôle `anon` lit `items`, `digests`, `sources` ; personne n'écrit depuis l'app. La connexion par code email (table `allowed_emails`, fonction `is_allowed`) reste dans le code et la base, prête à être réactivée. Le dépôt est public : aucune clé secrète.
- POC sans code (décision du DG du 11/12, après la fusion PR6/PR7) : la veille réelle reste lue depuis Supabase, mais Garder/Passer et les reçus de transfert sont des essais locaux au navigateur. Aucune RPC ni lecture de la sélection partagée. Aucun compte ni code d’équipe à demander. La proposition SQL `supabase/2026-12-11_selection.sql` demeure historique et n’est pas un prérequis de ce POC.
- Remplissage : une tâche planifiée Claude, chaque matin, suit `docs/tache-quotidienne.md` et écrit dans `items`, `digests` et la santé des `sources`. L'app n'écrit dans aucune de ces tables.
- Rotation : une seconde tâche planifiée, du lundi au samedi à 13 h 23 (Abidjan), suit `docs/tache-rotation.md` : elle lit chaque semaine les sources `wave` 3 (un lot par jour, `id % 5`) et 4 (le samedi), écrit dans `items` et met à jour `access`, `wave`, `note` et la santé des `sources`. Elle n'écrit jamais la synthèse.
- Types d'éléments (`items.kind`) : `ao`, `actu`, `concurrent`, et depuis le 08/12 `contexte` (infos générales majeures par pays : politique, sécurité, économie, bailleurs ; rares, affichées dans un bandeau « Contexte pays » distinct).
- Charte : Laterite #952822, Sable #F9D592, Brique #6B1A14, Argile #A8442D, Ocre #C49A3C, Pierre claire #F5F1EB, Bitume #2A2320 ; Barlow Condensed (titres), Source Sans 3 (texte).
- Dossier de réflexion (sources, automatisation) : sur le Mac de Jean-Baptiste, `INFRA/01_FRA_Inframan/App-Veille-INFRA/` (son propre AGENTS.md).
- Règles : français partout ; ne jamais inventer un avis, une date ou une URL ; ne pas modifier le schéma sans mettre à jour `supabase/schema.sql`.

## Tri quotidien — POC à faire essayer à Arnaud

Lire [docs/tri-quotidien.md](docs/tri-quotidien.md). Le DG a demandé un essai immédiatement accessible par lien, sans blocage, et autorisé explicitement la publication après contrôle. Ne pas rétablir de code d’équipe pour ce parcours. Les choix sous `veille-tri-v1:device` sont ceux de cet appareil, pas d’une identité vérifiée ni d’une sélection synchronisée. `?demo` garde ses exemples et rôles fictifs dans un stockage distinct.

L’interface est claire même avec un thème système sombre. Cartes compactes, glissement et boutons, recto-verso accessible au clavier, filtres repliables, annulation et reprise des passées. Les cartes déjà traitées ne reviennent que pour un changement important comparé à une valeur précédemment examinée. Les éléments gardés anciens restent récupérés par identifiant.

Garder ne déclenche aucun transfert. Le transfert au Go/No-Go reste explicitement simulé. Ne pas mélanger le POC avec les travaux Auth/RLS reportés ni appliquer une migration pour débloquer l’essai. Les fonctions commerciales, affectations et tâches restent exclusivement dans SharePoint. Tests sans services réels : `npm test` et `npm run test:browser`, aperçu `python3 preview-local.py 8768`.

## Carte commune aux rubriques

Une opportunité conserve le même identifiant, les mêmes informations et le même choix personnel depuis Synthèse, Appels d’offres, Actualités, Concurrents, Sélection et À trier. Les listes ouvrent la fiche recto-verso avec Garder/Passer/Annuler ; les liens de source restent externes. Préserver le contexte de consultation et le retour du focus à la fermeture. Ne pas recréer un stockage par rubrique ou présenter cette cohérence entre vues comme une synchronisation entre utilisateurs. La fiche reste ouverte après un geste et signale un échec sans le confirmer.
