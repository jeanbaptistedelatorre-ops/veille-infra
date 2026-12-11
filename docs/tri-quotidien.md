# Tri quotidien — fonctionnement et validation

## Périmètre

Offres à examiner → Garder / Passer → Tableau de présélection → Transfert distinct au Go/No-Go.

Le code reprend la sélection de la PR #6 et son code d’équipe, sans intégrer le chantier d’authentification reporté. Cette branche ne modifie ni le schéma SQL ni les droits Supabase. Le transfert reste une simulation locale. Aucun responsable, affectation, décision commerciale ou tâche n’est ajouté à la veille.

## Choix personnels et sélection commune

- En démonstration, la sélection et les rôles sont simulés sur le même navigateur. Il n’existe aucune synchronisation entre personnes ou appareils.
- En lecture connectée, les choix personnels restent sous `veille-tri-v1:device`, profil « Cet appareil ». Le prénom saisi avec le code d’équipe ne change pas ce profil et n’est pas une identité vérifiée.
- Garder utilise uniquement l’ajout idempotent `toggle_selection(p_on:true,p_code,p_by)` existant. L’attribution collective est relue après l’ajout. Un collègue qui avait déjà gardé l’offre conserve son attribution.
- Passer ne fait aucun appel d’écriture collectif. Annuler restaure le précédent choix personnel et **conserve toujours la sélection collective**, y compris un ajout effectué par le même navigateur. Le modèle partagé existant ne permet pas d’établir qu’aucun autre collègue n’en veut.
- Les choix et sélections anciens sont récupérés par identifiant indépendamment des 45 jours du fil de veille. Les filtres s’appliquent aux deux vues.

Le stockage dépend du navigateur et de l’adresse d’ouverture. Effacer les données du site efface les choix personnels et les reçus simulés. Les événements entre onglets provoquent une relecture, mais ne fournissent pas de verrou transactionnel entre écritures strictement simultanées. Ce stockage ne remplace pas un service d’identité ou de synchronisation.

## Changements et dates

Un geste conserve les valeurs réellement examinées : objet, pays, type d’avis, type de mission, acheteur, bailleur, échéance, référence et budget. Une différence affiche les valeurs avant/après et repropose la carte. Le score, une reformulation du résumé, l’ordre des pays et la date de découverte ne constituent pas un changement important.

Sans témoin antérieur, aucun changement historique n’est inventé. Les données absentes sont indiquées comme telles. Une échéance dépassée ne signifie pas NoGo ni abandon. Les exemples sont fixés au 11 décembre 2026, pour ne pas simuler un report à chaque nouvelle ouverture.

## Enregistrement et transfert

Le stockage local est vérifié avant l’ajout distant. Une erreur de stockage ou de RPC conserve la carte. Si l’ajout collectif réussit mais que la relecture ou l’enregistrement personnel échoue ensuite, le message distingue les deux résultats ; une reprise n’ajoute pas de doublon.

Les gestes concurrents sont bloqués pendant l’enregistrement. La fermeture ou l’annulation du dialogue de code remet la carte à disposition. Des données locales corrompues sont préservées et signalées ; les autres vues de veille restent accessibles.

« Transférer au Go/No-Go » ouvre une relecture des champs connus, puis « Simuler le transfert » crée un reçu local avec les valeurs de cet instant. Ouvrir à nouveau ce reçu ne crée pas un autre transfert. Aucun lien vers une ligne fictive n’est présenté comme réel. La décision, l’affectation, les tâches et la préparation sont exclusivement dans SharePoint.

## Contrôles

Validation locale du 11 décembre 2026 : **44 tests réussis** (17 métier, 12 navigateur, 15 raccordement public/code équipe), avec services simulés et aucun appel distant.

- `tests/tri-core.cjs` : persistance, choix par acteur, annulation, sélection du collègue, erreurs, changements prouvés et reçu de transfert figé.
- `tests/tri-browser.cjs` : parcours réels DOM, ordinateur et téléphone, filtres, fin de cartes, rechargement, stockage refusé, clavier et gestes tactiles Chrome.
- `tests/tri-public.cjs` : raccordement au contrat code d’équipe avec doubles Supabase ; aucune écriture réelle.

Les tests ne prouvent pas l’état du schéma de production, l’existence d’un code d’équipe opérationnel, ni un transfert SharePoint réel. Les captures sont générées dans `test-results/` et ne sont pas commitées.

## Publication

Cette branche complète la PR #6. La publication d’une branche et d’une pull request ne fusionne pas `main`, n’applique aucun SQL et ne déploie pas GitHub Pages. Vérifier les prérequis de la PR #6 avant une intégration ultérieure. Les contrôles et résultats de cette version sont indiqués dans sa pull request.
