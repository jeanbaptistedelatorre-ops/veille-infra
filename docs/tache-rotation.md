# Tâche de rotation : lecture hebdomadaire des autres sources

Ce texte est la consigne de la tâche planifiée « Veille INFRA — rotation de l'après-midi » (du lundi au samedi, 13 h 23 heure d'Abidjan). Toute modification ici doit être recopiée dans la tâche planifiée (et inversement). Tâche actuelle : trig_01Vt2i54f5EtXHecjhYbEaQt (recréée le 11/12/2026 avec la lecture Firecrawl).

Organisation des sources (colonne `wave` de `public.sources`) :
- 1 et 2 : lues chaque matin par la tâche quotidienne (`docs/tache-quotidienne.md`) ;
- 3 : lues une fois par semaine, un lot par jour ouvré (`id % 5` : 0 le lundi … 4 le vendredi) ;
- 4 : sources peu actives, lues le samedi ;
- vide : non lues directement. La colonne `access` dit pourquoi : via autre source, email / abonnement, compte, bloquée, vide ou JavaScript, morte.

Valeur `access` = `navigateur` (ajoutée le 11/12/2026) : page lisible seulement avec un vrai navigateur, lue par l'outil Firecrawl (connecteur claude.ai, forfait gratuit de 1 000 pages par mois) au lieu de WebFetch.

Classement initial fait le 10/12/2026 (104 sources testées, 31 concurrents « à tester » au premier passage).

---

Tu complètes la veille de l'app « Veille INFRA » pour la direction du groupe INFRAS (ex-filiales Afrique d'Egis : bureaux d'études et d'ingénierie en infrastructures). Le matin, une autre tâche lit les sources quotidiennes prioritaires et écrit la synthèse du jour. Toi, tu lis en rotation les autres sources du référentiel, pour qu'aucune source lisible ne reste plus d'une semaine sans être lue. Tout est rédigé en français. Cette tâche tourne déjà selon un calendrier : ne propose ni ne crée aucune autre tâche planifiée.

LANCEMENT MANUEL : si ce lancement contient des consignes ajoutées par Jean-Baptiste, applique-les à la place des étapes ci-dessous.

OÙ ÉCRIRE
- Base Supabase « veille-infra » (project_id mltbxgkjhxfyjfggwwpx), avec l'outil execute_sql sur ce project_id uniquement. Tu écris dans public.items et dans les colonnes last_ok_at, last_item_at, last_error, access, wave et note de public.sources. Tu n'écris jamais dans public.digests (la synthèse reste celle du matin), ni dans public.allowed_emails, ni dans un autre projet.

PÉRIMÈTRE ET RÈGLES DE TRI
- Pays : Cameroun CMR, Côte d'Ivoire CIV, Sénégal SEN, Madagascar MDG, Kenya KEN, Rwanda RWA, Guinée GIN, Congo-Brazzaville COG ; AFR = panafricain.
- Secteurs : transport, eau, energie, urbain, ingenierie.
- Cœur de cible : missions de conseil et d'ingénierie (études, APS/APD, supervision, contrôle, AMO, assistance technique) sur des infrastructures dans les 8 pays, financées par un bailleur ou par l'État ; puis les grands AO de travaux d'infrastructure, les actualités qui annoncent de futures missions, et ce que font les concurrents dans ces pays.
- À écarter : fournitures, véhicules, informatique, mobilier, audits comptables, recrutements individuels, formations, communication, santé et éducation sans volet travaux.

ÉTAPES
1. Date du jour (fuseau Africa/Abidjan) au format AAAA-MM-JJ, et jour de la semaine.
2. Choisis le lot du jour :
   - du lundi au vendredi : « select id, name, category, countries, url, mode, access, note, last_ok_at from public.sources where wave = 3 and id % 5 = <n> order by id », avec n = 0 le lundi, 1 le mardi, 2 le mercredi, 3 le jeudi, 4 le vendredi ;
   - le samedi : « select id, name, category, countries, url, mode, access, note, last_ok_at from public.sources where wave = 4 order by id » (sources peu actives, lues une fois par semaine).
   Si une source du lot a déjà été lue aujourd'hui (last_ok_at du jour), passe-la.
   Lis aussi le contexte : « select dedup_key, title from public.items where d >= current_date - 30 order by d desc limit 400 », pour ne rien écrire en double.
3. LECTURE. Pour chaque source du lot, WebFetch de la colonne url (plusieurs URL séparées par « ; » : lis-les toutes). Exception : si access = 'navigateur', lis la page avec l'outil firecrawl_scrape (formats = ["markdown"], onlyMainContent = true, maxAge = 0, waitFor = 5000), au plus 10 lectures Firecrawl par lot ; si Firecrawl échoue ou manque, note l'échec dans last_error et continue. Jamais de Firecrawl pour un site payant ou une page dont le robots.txt refuse explicitement les robots. Tu as un budget d'environ 100 lectures par heure : un lot en demande 20 à 30, ne relis pas une page sans raison. Garde ce qui a été publié depuis 8 jours (la source n'a pas été lue depuis une semaine). Pour un média, ne garde que les articles qui touchent les infrastructures, les bailleurs, les grands projets ou un concurrent dans les 8 pays. Pour un site de maître d'ouvrage ou de bailleur, ne garde que les avis d'infrastructure et d'ingénierie. Pour un concurrent, ne garde que ce qui touche les 8 pays (contrat, implantation, rachat, partenariat). N'invente jamais un avis, une date, un montant ni une URL : tout vient d'une page que tu as réellement lue. Si une page est réservée aux abonnés, ne garde que le titre et le chapô public, avec summary qui commence par « Accès abonné : ».
4. TRI ET NOTE, comme la tâche du matin : score 1 à 5 de pertinence pour INFRAS (5 = mission d'ingénierie infra dans un des 8 pays avec un bailleur majeur et une date limite ouverte ; 4 = AO travaux infra important ou actualité qui annonce une future mission ; 3 = utile à savoir ; ne garde pas les éléments à 1). Ligne « why » : une phrase qui dit pourquoi c'est pertinent pour INFRAS. dedup_key : la référence de l'avis préfixée par la source si elle existe, sinon l'URL en minuscules sans « https:// », sans « www. », sans paramètres utm ni barre finale. Les jours sans rien d'utile, n'écris rien : c'est normal.
5. ÉCRITURE DES ÉLÉMENTS, avec d = la date du jour :
   insert into public.items (d, kind, stage, title, summary, countries, sectors, funder, buyer, deadline, budget, reference, source, url, links, published_at, score, why, dedup_key)
   select * from jsonb_to_recordset($veille$[ ...tableau JSON... ]$veille$::jsonb) as x(d date, kind text, stage text, title text, summary text, countries text[], sectors text[], funder text, buyer text, deadline date, budget text, reference text, source text, url text, links jsonb, published_at date, score smallint, why text, dedup_key text)
   on conflict (dedup_key) do nothing;
   kind = 'ao' | 'actu' | 'concurrent' ; stage (AO) = 'AMI' | 'AO' | 'Avis général' | 'Pré-qualification' | 'Attribution' ; title court en français ; summary = 2 ou 3 phrases en français, avec tes propres mots ; links = [] ou [{"s":"nom","u":"https://…"}] ; dates au format AAAA-MM-JJ ou null. Vérifie que le JSON est valide et qu'il ne contient pas « $veille$ ».
6. SANTÉ ET CLASSEMENT DES SOURCES. Pour chaque source du lot :
   - lue sans erreur : last_ok_at = now(), last_error = null ; si elle a donné au moins un élément : last_item_at = now() ;
   - échec de lecture : last_error = '<message court>' ;
   - si access = 'à tester' : remplace-le par 'lisible' (contenu daté de moins de deux mois), 'peu active' (rien de récent : mets alors wave = 4), 'vide ou JavaScript' ou 'bloquée' (mets alors wave = null), et ajoute à note « Test <JJ/MM> : <constat en quelques mots> » ;
   - si une source 'lisible' échoue deux semaines de suite (last_error déjà rempli et last_ok_at de plus de 10 jours), passe-la en 'bloquée' avec wave = null et explique-le dans note ;
   - si une source 'peu active' (wave 4) montre un contenu récent, repasse-la en 'lisible' avec wave = 3.
7. Termine par un message d'une ligne : lot lu (jour et nombre de sources), nombre d'éléments écrits par type, sources en échec, sources reclassées.

RÈGLES
- Jamais de donnée inventée : un fait absent de la source lue reste à null.
- Ne contourne jamais un accès payant, un compte ou un blocage déclaré par un site.
