# Veille INFRA

Application installable (iPhone, Android, ordinateur) de veille infrastructures Afrique pour le groupe INFRAS : synthèse du jour, appels d'offres et AMI, actualités, concurrents, sur 8 pays (Cameroun, Côte d'Ivoire, Sénégal, Madagascar, Kenya, Rwanda, Guinée, Congo-Brazzaville).

- **App** : page web statique (`index.html`, `sw.js`, `manifest.webmanifest`) publiée par GitHub Pages. Aucune donnée dans ce dépôt.
- **Données** : base Supabase `veille-infra` (tables `items`, `digests`, `sources`, `allowed_emails`). Lecture réservée aux emails autorisés (RLS), connexion par code reçu par email.
- **Alimentation** : une tâche Claude planifiée chaque matin collecte les sources, note leur pertinence, résume et écrit dans Supabase. Voir `docs/tache-quotidienne.md`.
- **Schéma** : `supabase/schema.sql` ; référentiel des sources : `supabase/seed_sources.sql` (231 sources, référentiel V2).

Installer sur téléphone : ouvrir l'adresse GitHub Pages dans Safari (iPhone) ou Chrome (Android), puis « Ajouter à l'écran d'accueil ».

Aperçu sans base : ajouter `?demo` à l'adresse (exemples fictifs).

Ajouter une personne : `insert into public.allowed_emails (email, name) values ('prenom.nom@domaine', 'Prénom Nom');`
