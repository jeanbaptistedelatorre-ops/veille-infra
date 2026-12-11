# Veille INFRA

Application de veille infrastructures Afrique : synthèse du jour, appels d’offres et AMI, actualités et concurrents sur huit pays.

## Essayer le POC

[Ouvrir Veille INFRA](https://jeanbaptistedelatorre-ops.github.io/veille-infra/). La vue **À trier** permet de garder ou passer les offres sans compte ni code d’équipe. Les offres affichées proviennent de la veille réelle ; les gestes sont des essais enregistrés seulement sur ce navigateur, sans sélection partagée ni décision commerciale.

L’interface reste claire, même si le téléphone utilise un thème sombre. Une carte compacte présente l’essentiel ; **Retourner la carte** affiche les informations détaillées et les sources. Glisser à droite pour garder, à gauche pour passer, ou utiliser les deux boutons. Les filtres pays, secteur et recherche sont repliables. Le dernier geste personnel peut être annulé ; les offres passées et la sélection restent accessibles après rechargement.

Depuis **Synthèse**, **Appels d’offres**, **Actualités**, **Concurrents** ou **Sélection**, cliquer sur le titre ou sur **Ouvrir la carte** ouvre la même fiche recto-verso. Garder, Passer et Annuler y sont disponibles sans changer de rubrique. Les choix sont repris dans toutes les vues du même navigateur ; une offre traitée disparaît de la pile À trier tant qu’elle reste inchangée. Fermer la fiche ramène à la liste avec ses filtres, sa date de synthèse et sa position de lecture. Les liens de source restent des liens externes distincts.

Le transfert au Go/No-Go reste séparé et **simulé** : aucune ligne SharePoint réelle n’est créée. Décision, affectation, tâches, préparation et suivi des offres restent dans SharePoint.

## Données et choix d’essai

Le site lit les données de veille dans Supabase. **Garder et Passer n’appellent aucune RPC et n’écrivent aucune donnée distante.** Le POC ne lit pas la sélection partagée et ne dépend ni de sa table ni d’un code d’équipe. Les choix personnels existants du profil de cet appareil sont conservés. Ils ne sont pas synchronisés entre appareils ou utilisateurs ; effacer les données du site les efface.

`?demo` conserve des exemples fictifs et des rôles simulés pour les contrôles isolés. Ce mode utilise un stockage distinct du parcours public. La proposition de sélection par code de la PR #6 demeure dans l’historique et les fichiers SQL ; elle n’est pas activée par le POC. Les travaux d’authentification/RLS reportés restent séparés.

## Essayer sans services distants

```sh
python3 preview-local.py 8768 --open
```

Ouvrir http://127.0.0.1:8768/?demo et conserver le terminal ouvert. Sur macOS, `Ouvrir-Tri-Local.command` lance cet aperçu. Le serveur écoute uniquement sur le poste, retire les appels distants et utilise les polices locales. `Ctrl+C` l’arrête.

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
