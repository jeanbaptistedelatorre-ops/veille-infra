-- Sélection : l'équipe « garde » un élément (étoile) pour préparer une offre.
-- À appliquer seulement après accord de Jean-Baptiste (veille-infra, mltbxgkjhxfyjfggwwpx).
--
-- Principe de sécurité (lecture ouverte par lien, écriture protégée par un code d'équipe) :
-- - tout le monde (anon) LIT la sélection, comme le reste de l'app ;
-- - personne n'écrit directement dans la table : aucune politique d'écriture, aucun droit insert/update/delete ;
-- - l'écriture passe uniquement par la fonction toggle_selection(), qui vérifie le code d'équipe
--   contre son empreinte (bcrypt) rangée dans le schéma privé « private », non exposé par l'API.
-- - Le code lui-même n'est JAMAIS dans ce dépôt public. Pour le poser ou le changer (SQL, rôle de service) :
--     insert into private.team_code (id, hash) values (1, extensions.crypt('<code>', extensions.gen_salt('bf', 10)))
--     on conflict (id) do update set hash = excluded.hash, changed_at = now();

-- 1. Code d'équipe (privé)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.team_code (
  id         smallint primary key default 1 check (id = 1),
  hash       text not null,
  changed_at timestamptz not null default now()
);

-- 2. La sélection
create table if not exists public.selection (
  item_id     bigint primary key references public.items(id) on delete cascade,
  by_name     text,                                  -- prénom de qui a sélectionné (saisi une fois sur le téléphone)
  note        text,                                  -- commentaire libre (optionnel)
  created_at  timestamptz not null default now()
);
alter table public.selection enable row level security;
drop policy if exists "lecture publique" on public.selection;
create policy "lecture publique" on public.selection for select to anon, authenticated using (true);
grant select on public.selection to anon, authenticated;
revoke insert, update, delete, truncate on public.selection from anon, authenticated;

-- 3. Vérifier le code (pour l'écran de saisie)
create or replace function public.check_team_code(p_code text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.team_code t
    where length(coalesce(p_code,'')) between 6 and 200
      and t.hash = extensions.crypt(p_code, t.hash)
  );
$$;

-- 4. Ajouter ou retirer un élément de la sélection (p_on = true : garder ; false : retirer)
create or replace function public.toggle_selection(p_item bigint, p_on boolean, p_code text, p_by text default null)
returns boolean
language plpgsql volatile security definer
set search_path = ''
as $$
begin
  if not public.check_team_code(p_code) then
    raise exception 'Code d''équipe incorrect' using errcode = '28000';
  end if;
  if p_on then
    insert into public.selection (item_id, by_name)
    values (p_item, nullif(left(trim(coalesce(p_by,'')), 40), ''))
    on conflict (item_id) do nothing;
  else
    delete from public.selection where item_id = p_item;
  end if;
  return p_on;
end;
$$;

revoke all on function public.check_team_code(text) from public;
revoke all on function public.toggle_selection(bigint, boolean, text, text) from public;
grant execute on function public.check_team_code(text) to anon, authenticated;
grant execute on function public.toggle_selection(bigint, boolean, text, text) to anon, authenticated;
