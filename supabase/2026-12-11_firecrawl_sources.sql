-- À appliquer seulement après accord de Jean-Baptiste (veille-infra, mltbxgkjhxfyjfggwwpx).
-- Sources testées le 11/12/2026 avec Firecrawl : contenu daté de moins de deux mois.

-- Lues chaque matin (wave 2) : portails d'AO à fort volume
update public.sources set access = 'navigateur', wave = 2, url = 'https://tenders.go.ke/tenders',
  note = coalesce(note,'') || ' | Test 11/12 Firecrawl : liste des AO actifs lisible (659 avis, dates limites)'
  where id = 146;
update public.sources set access = 'navigateur', wave = 2,
  note = coalesce(note,'') || ' | Test 11/12 Firecrawl : avis du 10/12 lisibles'
  where id = 165;
update public.sources set access = 'navigateur', wave = 2,
  note = coalesce(note,'') || ' | Test 11/12 Firecrawl : AO SONEB du 10/12 lisible'
  where id = 29;
update public.sources set access = 'navigateur', wave = 2,
  note = coalesce(note,'') || ' | Test 11/12 Firecrawl : 5 AMI de consultance lisibles'
  where id = 149;

-- Lues une fois par semaine (wave 3, rotation)
update public.sources set access = 'navigateur', wave = 3,
  note = coalesce(note,'') || ' | Test 11/12 Firecrawl : lisible, contenu récent'
  where id in (30, 85, 88, 155, 196, 223);
