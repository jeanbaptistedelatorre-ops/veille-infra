# Veille INFRA

Application de veille infrastructures Afrique : synthèse du jour, appels d’offres et AMI, actualités et concurrents sur huit pays.

## Tri quotidien

Une carte à la fois, avec filtres pays/secteur/recherche, détail et source : **Garder** ajoute à la présélection ; **Passer** écarte uniquement pour ce navigateur. Le geste tactile complète les boutons. Le dernier choix personnel peut être annulé et les offres passées restent consultables.

Le tableau de présélection distingue les choix de cet appareil et la sélection commune. Une carte déjà traitée n’est reproposée que si une donnée importante a changé depuis sa lecture. Le transfert au Go/No-Go reste séparé et **simulé** : aucune ligne SharePoint réelle n’est créée. Décision, affectation, tâches et suivi des offres restent dans SharePoint.

## Essayer sans services distants

```sh
python3 preview-local.py 8768 --open
```

Ouvrir http://127.0.0.1:8768/?demo et conserver le terminal ouvert. Sur macOS, `Ouvrir-Tri-Local.command` effectue ce lancement. Les exemples sont fictifs, les rôles sont simulés et les choix restent sur ce navigateur. Le serveur écoute uniquement sur le poste, retire les appels distants et utilise les polices locales. `Ctrl+C` l’arrête.

## Données et accès de cette branche

Cette évolution s’appuie sur la proposition de sélection de la PR #6 : lecture publique existante, ajout collectif protégé par code d’équipe. Le prénom associé au code est déclaratif. Les choix personnels sont ceux de **cet appareil**, pas ceux d’une identité authentifiée ni synchronisée entre appareils.

Les contrats de base sont dans `supabase/schema.sql` et `supabase/2026-12-11_selection.sql`, hérités de la PR #6 et inchangés ici. Le dépôt de ce code n’applique aucune migration et ne configure pas le code d’équipe. Une sélection distante indisponible est signalée ; Garder n’est confirmé qu’après ajout et relecture réussis.

Les propositions locales d’authentification et de RLS reportées ne font pas partie de cette branche. Les procédures de collecte (`docs/tache-quotidienne.md`, `docs/tache-rotation.md`) sont conservées.

## Vérifier

```sh
node --test tests/tri-core.cjs
npm ci
npx playwright install chromium
# Dans un autre terminal, laisser tourner preview-local.py :
npm run test:browser
```

Pour utiliser Chrome déjà installé : définir `CHROME_PATH` vers l’exécutable. `VEILLE_TEST_URL` permet un autre port local et `VEILLE_TEST_OUTPUT` un dossier de captures. Les tests utilisent des profils isolés et des doubles du service ; aucune donnée distante n’est modifiée.

[Comportement détaillé, limites et reprise](docs/tri-quotidien.md). Les licences des polices embarquées sont dans `tri-fonts/`.
