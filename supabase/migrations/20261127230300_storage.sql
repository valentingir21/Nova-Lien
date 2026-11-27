-- =====================================================================
-- Storage : buckets PRIVÉS, accès par URLs signées à durée courte.
-- Les policies s'appuient sur les tables (et donc sur leur RLS).
--   dog-photos : {dog_id}/{fichier}
--   media      : {dog_id}/{fichier}  (admin)
--                {dog_id}/feedback/{fichier}  (client, retour de séance)
--   resources  : {fichier}
-- Limite par fichier : 50 Mo (plafond du plan gratuit Supabase).
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('dog-photos', 'dog-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']),
  ('media', 'media', false, 52428800, array['image/*', 'video/*']),
  ('resources', 'resources', false, 52428800, array['application/pdf', 'image/*', 'video/*'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.try_uuid(t text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return t::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function private.try_uuid(text) to authenticated;

-- Admin : tout sur les trois buckets
create policy storage_admin_all on storage.objects
  for all to authenticated
  using (bucket_id in ('dog-photos', 'media', 'resources') and (select private.is_admin()))
  with check (bucket_id in ('dog-photos', 'media', 'resources') and (select private.is_admin()));

-- Photos de chien : le propriétaire du duo peut les lire
create policy storage_dog_photos_owner_read on storage.objects
  for select to authenticated
  using (bucket_id = 'dog-photos' and private.owns_dog(private.try_uuid((storage.foldername(name))[1])));

-- Médias : lisibles seulement si la ligne public.media correspondante l'est (RLS)
create policy storage_media_owner_read on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and exists (select 1 from public.media m where m.storage_path = storage.objects.name));

-- Le client dépose ses photos / vidéos de retour dans {dog_id}/feedback/
create policy storage_media_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = 'feedback'
    and private.owns_dog(private.try_uuid((storage.foldername(name))[1]))
  );
create policy storage_media_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = 'feedback'
    and owner_id = (select auth.uid())::text
  );

-- Ressources : lisibles si la ressource l'est (RLS de public.resources)
create policy storage_resources_read on storage.objects
  for select to authenticated
  using (bucket_id = 'resources' and exists (select 1 from public.resources r where r.storage_path = storage.objects.name));
