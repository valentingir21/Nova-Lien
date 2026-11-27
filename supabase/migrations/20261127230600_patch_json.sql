-- Mise à jour atomique d'une sous-clé jsonb (sauvegarde automatique des
-- sections « Règles de vie », « Besoins », etc.). SECURITY INVOKER : la RLS
-- s'applique, seule l'administratrice peut écrire ces colonnes.
create or replace function public.patch_json_field(tbl text, row_key uuid, col text, k text, v jsonb)
returns timestamptz language plpgsql security invoker set search_path = '' as $$
declare
  keycol text;
  ts timestamptz;
begin
  if tbl = 'dogs' and col in ('development', 'life_rules', 'needs', 'basics') then
    keycol := 'id';
  elsif tbl = 'private_notes' and col = 'observations' then
    keycol := 'dog_id';
    insert into public.private_notes (dog_id) values (row_key) on conflict (dog_id) do nothing;
  else
    raise exception 'Champ non autorisé' using errcode = '42501';
  end if;
  if k !~ '^[a-z_]{1,40}$' then
    raise exception 'Clé invalide' using errcode = '22023';
  end if;
  execute format(
    'update public.%I set %I = coalesce(%I, ''{}''::jsonb) || jsonb_build_object($1::text, $2) where %I = $3 returning updated_at',
    tbl, col, col, keycol
  ) into ts using k, v, row_key;
  return ts;
end;
$$;
revoke execute on function public.patch_json_field(text, uuid, text, text, jsonb) from public, anon;
grant execute on function public.patch_json_field(text, uuid, text, text, jsonb) to authenticated;
