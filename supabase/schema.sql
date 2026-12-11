-- Veille INFRA : schéma de la base (Supabase / Postgres 17)
-- Lecture réservée aux emails autorisés (table allowed_emails).
-- Écriture : uniquement par la tâche quotidienne (outils Supabase, rôle de service), jamais depuis l'app.

-- 1. Éléments de veille : appels d'offres, actualités, concurrents
create table if not exists public.items (
  id            bigint generated always as identity primary key,
  d             date        not null,                 -- jour de veille où l'élément a été collecté
  kind          text        not null check (kind in ('ao','actu','concurrent','contexte')),
  stage         text,                                 -- AO : 'AMI', 'AO', 'Avis général', 'Pré-qualification', 'Attribution', 'Résultat'
  title         text        not null,
  summary       text,                                 -- résumé en 2-3 phrases, en français
  countries     text[]      not null default '{}',    -- CMR, CIV, SEN, MDG, KEN, RWA, GIN, COG ; AFR = panafricain
  sectors       text[]      not null default '{}',    -- transport, eau, energie, urbain, ingenierie
  funder        text,                                 -- bailleur : Banque mondiale, BAD, AFD, UE…
  buyer         text,                                 -- maître d'ouvrage / agence d'exécution
  deadline      date,                                 -- date limite de remise (AO)
  budget        text,                                 -- montant tel qu'annoncé, texte libre
  reference     text,                                 -- numéro d'avis
  source        text        not null,                 -- nom de la source principale
  url           text        not null,                 -- lien principal
  links         jsonb       not null default '[]',    -- autres liens [{s, u}]
  published_at  date,                                 -- date de publication à la source
  score         smallint    check (score between 1 and 5), -- pertinence pour INFRAS
  why           text,                                 -- une ligne : pourquoi c'est pertinent
  dedup_key     text        not null unique,          -- clé de dédoublonnage (référence ou url normalisée)
  created_at    timestamptz not null default now()
);
create index if not exists items_d_idx        on public.items (d desc);
create index if not exists items_kind_idx     on public.items (kind);
create index if not exists items_deadline_idx on public.items (deadline);

-- 2. Synthèse du jour
create table if not exists public.digests (
  d          date primary key,
  data       jsonb not null,   -- {headline, points:[...], countries:{CMR:"..."}, watch:[...], stats:{...}}
  created_at timestamptz not null default now()
);

-- 3. Référentiel des sources (import du référentiel V2), avec suivi de santé
create table if not exists public.sources (
  id           int primary key,
  name         text not null,
  category     text,
  countries    text,
  url          text,
  mode         text,
  feed         text,
  access       text,
  frequency    text,
  lang         text,
  relevance    smallint,
  status       text,
  note         text,
  wave         smallint,           -- vague de branchement (1 à 4), null = non branchée
  last_ok_at   timestamptz,        -- dernière lecture réussie
  last_item_at timestamptz,        -- dernier élément nouveau
  last_error   text
);

-- 4. Accès
create table if not exists public.allowed_emails (
  email    text primary key,
  name     text,
  added_at timestamptz not null default now()
);

create or replace function public.is_allowed()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.allowed_emails a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_allowed() from public;
grant execute on function public.is_allowed() to authenticated;

alter table public.items          enable row level security;
alter table public.digests        enable row level security;
alter table public.sources        enable row level security;
alter table public.allowed_emails enable row level security;

drop policy if exists "lecture equipe" on public.items;
drop policy if exists "lecture equipe" on public.digests;
drop policy if exists "lecture equipe" on public.sources;
drop policy if exists "soi-meme" on public.allowed_emails;
create policy "lecture equipe" on public.items   for select to authenticated using (public.is_allowed());
create policy "lecture equipe" on public.digests for select to authenticated using (public.is_allowed());
create policy "lecture equipe" on public.sources for select to authenticated using (public.is_allowed());
-- chacun peut vérifier qu'il est autorisé (et rien d'autre)
create policy "soi-meme" on public.allowed_emails for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 5. Droits d'API explicites (projet créé sans « Grant API access automatically »)
grant usage on schema public to authenticated;
grant select on public.items, public.digests, public.sources, public.allowed_emails to authenticated;
revoke all on public.items, public.digests, public.sources, public.allowed_emails from anon;

-- 6. Lecture publique (décision du 08/12/2026 : l'app se partage par simple lien, comme l'appli Espagne).
--    Pour revenir à l'accès réservé : supprimer ces trois politiques et révoquer select à anon.
grant usage on schema public to anon;
grant select on public.items, public.digests, public.sources to anon;
create policy "lecture publique" on public.items   for select to anon using (true);
create policy "lecture publique" on public.digests for select to anon using (true);
create policy "lecture publique" on public.sources for select to anon using (true);

-- 7. Sélection de l'équipe (11/12/2026) : table public.selection, écriture seulement par la fonction
--    toggle_selection() protégée par un code d'équipe (empreinte dans private.team_code).
--    Détail et SQL complet : supabase/2026-12-11_selection.sql
