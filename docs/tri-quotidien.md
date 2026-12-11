# Tri quotidien — POC sans code

## Périmètre courant

Offres à examiner → Garder / Passer → Tableau de présélection → Transfert distinct au Go/No-Go.

Le 11 décembre 2026, après la fusion PR6/PR7, Jean-Baptiste a demandé qu’Arnaud puisse essayer le produit sans code ni blocage. La veille réelle reste consultable ; toutes les sélections de ce POC sont des essais locaux. La technique de synchronisation et de sécurité sera reprise ultérieurement. Le DG a explicitement autorisé le push et la publication après contrôle, sans nouvelle confirmation.

Aucune mutation Supabase ou SharePoint n’est réalisée par les gestes. Aucun responsable, affectation, décision commerciale ou tâche n’est ajouté à la veille.

## Cartes et parcours

La vue À trier s’ouvre par défaut. Le thème reste clair, indépendamment du thème système. Le recto compact présente le pays, l’avis, l’objet, le délai, le type de mission et l’essentiel du résumé et de l’intérêt possible. **Retourner la carte** donne accès aux informations complètes et aux sources ; **Retour à la carte** revient au recto. Le bouton fonctionne également au clavier.

Un glissement horizontal volontaire garde à droite ou passe à gauche, avec un retour visuel. Les boutons réalisent les mêmes gestes. Le défilement vertical, les liens et les contrôles ne déclenchent pas de tri. Les animations respectent la préférence de réduction du mouvement.

Les filtres pays, secteur et recherche sont repliables. La progression, les opportunités passées, le dernier geste à annuler et la fin de pile restent accessibles.

## Une même fiche depuis chaque rubrique

Depuis Synthèse, Appels d’offres, Actualités, Concurrents ou Sélection, le titre et le bouton **Ouvrir la carte** donnent accès à la fiche commune. Cliquer sur une zone libre de la carte permet la même ouverture ; les boutons et les liens conservent leur action propre. Les liens de source ouvrent le document externe, sans choisir l’opportunité.

La fiche reprend le recto-verso de À trier, avec les mêmes informations et les actions Garder, Passer et Annuler. Elle reste ouverte après un choix, indique son état et permet de revenir à la rubrique d’origine. Une erreur d’enregistrement reste visible dans la fiche et ne valide pas le geste. Les actualités et mouvements de concurrents ne reçoivent pas d’échéance ou de type de mission fictifs.

Toutes les vues relisent le même choix pour un même identifiant : Garder dans la synthèse apparaît dans la sélection et dans les autres listes ; l’offre ne revient plus dans À trier tant qu’elle est inchangée. Passer et Annuler utilisent le même état personnel. Cette cohérence entre rubriques concerne **le même navigateur**, sans synchronisation distante.

Fermer la fiche, y compris avec Échap, préserve la rubrique, les filtres, le jour choisi dans la synthèse et la position de lecture ; le focus revient à l’élément d’ouverture. Le titre, le retournement et les actions restent utilisables au clavier. Le glissement utilise les mêmes gestes que la pile de tri. Le transfert au Go/No-Go conserve son parcours distinct et simulé.

## Persistance et limites

- Le parcours public conserve les choix sous `veille-tri-v1:device`, profil « Cet appareil ». Les choix existants dans ce profil sont préservés.
- Garder, Passer et Annuler utilisent le stockage du navigateur. Le parcours ne demande aucun code et n’appelle aucune RPC de sélection. Il ne lit pas la sélection partagée Supabase.
- Le tableau public présente les choix personnels d’essai. Il n’affirme aucune synchronisation ni identité vérifiée.
- Les éléments gardés ou passés anciens sont récupérés par identifiant, indépendamment des 45 jours du fil de veille. Un élément absent du service ne peut pas être reconstitué ; le choix local reste conservé.
- `?demo` utilise des exemples et rôles simulés dans un stockage séparé. Les sélections collectives de ce mode sont fictives et limitées à ce navigateur.

Le stockage dépend du navigateur et de l’adresse d’ouverture. Effacer les données du site efface les choix personnels et les reçus simulés. Les événements entre onglets provoquent une relecture, sans verrou transactionnel entre écritures strictement simultanées. Une erreur ou une corruption est signalée sans écraser les choix ni confirmer le geste.

## Changements et dates

Un geste conserve les valeurs examinées : objet, pays, type d’avis, type de mission, acheteur, bailleur, échéance, référence et budget. Une différence importante affiche les valeurs avant/après et repropose la carte. Le score, une reformulation du résumé, l’ordre des pays et la date de découverte ne suffisent pas.

Sans témoin antérieur, aucun changement historique n’est inventé. Les données absentes sont indiquées. Une échéance dépassée ne signifie pas NoGo ni abandon. Les exemples fictifs sont fixés au 11 décembre 2026.

## Transfert distinct

« Transférer au Go/No-Go » ouvre une relecture des champs connus. « Simuler le transfert » crée un reçu local avec les valeurs de cet instant. Le reçu peut être rouvert sans doublon. Aucune ligne SharePoint réelle ni faux lien vers une ligne n’est créé. Garder ne lance jamais ce transfert. La décision, l’affectation, les tâches et la préparation restent exclusivement dans SharePoint.

## Contrôles et publication

Validation de la carte commune le 11 décembre 2026 : **49 tests réussis** — 17 métier, 12 démo et 20 parcours publics, dont 8 nouveaux contrôles de la carte commune. Les services sont isolés, sans RPC ni lecture de la sélection partagée et sans requête distante. La validation couvre notamment la cohérence entre rubriques, la fiche ouverte depuis une liste, le recto-verso, les choix et leur annulation, la conservation du contexte, le clavier et le focus, les erreurs et le tactile. Contrôle complémentaire dans le navigateur sur ordinateur : Appels d’offres → fiche → verso → Garder → Annuler → fermeture et retour du focus. Les 41 tests du POC sans code précédent restent un résultat historique.

Les scripts `tests/tri-core.cjs`, `tests/tri-browser.cjs` et `tests/tri-public.cjs` vérifient les gestes, la persistance, les erreurs, le recto-verso, les filtres, le tactile et l’absence d’écriture distante. Les profils et services sont isolés. Les résultats datés de cette version sont consignés dans la pull request ; les captures de contrôle restent dans `test-results/` et ne sont pas commitées.

Les 44 tests de la version PR7 précédente concernaient le contrat par code d’équipe ; ils restent un résultat historique et ne valent pas validation du nouveau POC. La publication de fichiers sur GitHub Pages n’applique aucune migration. Les fichiers SQL hérités de PR6 sont conservés sans activation ; les travaux Auth/RLS reportés restent distincts.
