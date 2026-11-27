-- =====================================================================
-- Fonctions d'aide (schéma privé, non exposé par l'API) et triggers
-- =====================================================================

create schema if not exists private;
grant usage on schema private to authenticated, anon;

-- Rôle de l'utilisateur courant -----------------------------------------
create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create or replace function private.my_client_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select p.client_id from public.profiles p where p.id = (select auth.uid());
$$;

create or replace function private.owns_dog(d uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.dogs g
    where g.id = d and g.client_id = private.my_client_id()
  );
$$;

create or replace function private.report_visible(r uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.session_reports s
    where s.id = r and s.status = 'published' and private.owns_dog(s.dog_id)
  );
$$;

create or replace function private.paris_today()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Paris')::date;
$$;

grant execute on function private.is_admin(), private.my_client_id(), private.owns_dog(uuid),
  private.report_visible(uuid), private.paris_today() to authenticated;

-- updated_at / updated_by ------------------------------------------------
create or replace function private.touch_profile()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce((select auth.uid()), new.updated_by);
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'clients', 'profiles', 'client_preferences', 'dogs', 'duo_problems', 'duo_objectives',
    'private_notes', 'packages', 'places', 'appointments', 'resources', 'session_reports',
    'report_private_notes', 'homework', 'client_feedback', 'templates', 'testimonials', 'settings'
  ] loop
    if t = 'profiles' then
      execute format('create trigger %I_touch before update on public.%I for each row execute function private.touch_profile()', t, t);
    else
      execute format('create trigger %I_touch before update on public.%I for each row execute function private.touch()', t, t);
    end if;
  end loop;
end;
$$;

-- Historique des modifications -------------------------------------------
-- Une ligne par champ modifié (update), une ligne par création / suppression.
create or replace function private.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  k text;
  o jsonb;
  n jsonb;
  rid text;
begin
  if tg_op = 'INSERT' then
    n := to_jsonb(new);
    rid := coalesce(n->>'id', n->>'dog_id', n->>'report_id', n->>'client_id');
    insert into public.audit_log (table_name, row_id, action, actor)
      values (tg_table_name, rid, 'insert', (select auth.uid()));
    return new;
  elsif tg_op = 'DELETE' then
    o := to_jsonb(old);
    rid := coalesce(o->>'id', o->>'dog_id', o->>'report_id', o->>'client_id');
    insert into public.audit_log (table_name, row_id, action, old_value, actor)
      values (tg_table_name, rid, 'delete', o, (select auth.uid()));
    return old;
  end if;

  o := to_jsonb(old);
  n := to_jsonb(new);
  rid := coalesce(n->>'id', n->>'dog_id', n->>'report_id', n->>'client_id');
  for k in select jsonb_object_keys(n) loop
    continue when k in ('updated_at', 'updated_by', 'created_at');
    if (o->k) is distinct from (n->k) then
      insert into public.audit_log (table_name, row_id, action, field, old_value, new_value, actor)
        values (tg_table_name, rid, 'update', k, o->k, n->k, (select auth.uid()));
    end if;
  end loop;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'clients', 'client_preferences', 'dogs', 'duo_problems', 'duo_objectives', 'private_notes',
    'packages', 'appointments', 'session_reports', 'report_private_notes', 'homework',
    'client_feedback', 'resources', 'testimonials', 'settings'
  ] loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function private.audit_row()', t, t);
  end loop;
end;
$$;

-- Garde-fous sur les champs réservés à l'administratrice ------------------
-- Le client peut modifier son retour, mais pas l'indicateur « lu ».
create or replace function private.guard_feedback()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_admin() then
    if tg_op = 'UPDATE' then
      new.read_by_admin_at := old.read_by_admin_at;
      new.report_id := old.report_id;
      new.dog_id := old.dog_id;
    else
      new.read_by_admin_at := null;
    end if;
  end if;
  return new;
end;
$$;
create trigger client_feedback_guard before insert or update on public.client_feedback
  for each row execute function private.guard_feedback();

-- Un témoignage déposé par un client est toujours « en attente ».
create or replace function private.guard_testimonial()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_admin() then
    new.status := 'pending';
    new.published_at := null;
  end if;
  return new;
end;
$$;
create trigger testimonials_guard before insert or update on public.testimonials
  for each row execute function private.guard_testimonial();

-- Date de publication d'un compte rendu ---------------------------------
create or replace function private.report_published_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := coalesce(new.published_at, now());
  elsif new.status = 'draft' then
    new.published_at := null;
  end if;
  return new;
end;
$$;
create trigger session_reports_published before insert or update on public.session_reports
  for each row execute function private.report_published_at();

-- =====================================================================
-- RPC exposées
-- =====================================================================

-- Le client confirme un rendez-vous (seul changement de statut qui lui est ouvert).
create or replace function public.confirm_appointment(appointment uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.appointments a
     set status = 'confirmed', confirmed_at = now()
   where a.id = appointment
     and a.status = 'to_confirm'
     and (private.owns_dog(a.dog_id) or private.is_admin());
  if not found then
    raise exception 'Rendez-vous introuvable ou déjà confirmé' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.confirm_appointment(uuid) from public, anon;
grant execute on function public.confirm_appointment(uuid) to authenticated;

-- Nom affichable d'un auteur de modification (« Modifié par Amandine »).
create or replace function public.profile_name(uid uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(p.display_name, case when p.role = 'admin' then 'Amandine' else 'Vous' end)
    from public.profiles p
   where p.id = uid
     and (private.is_admin() or p.id = (select auth.uid()) or p.role = 'admin');
$$;
revoke execute on function public.profile_name(uuid) from public, anon;
grant execute on function public.profile_name(uuid) to authenticated;

-- Recherche de dossiers côté admin (paginée, s'appuie sur les index trigram).
create or replace function public.search_duos(
  q text default '',
  filter text default 'active',
  lim int default 24,
  off int default 0
)
returns table (
  dog_id uuid,
  dog_name text,
  photo_path text,
  client_id uuid,
  client_first_name text,
  client_last_name text,
  phone text,
  email text,
  invited_at timestamptz,
  activated_at timestamptz,
  archived_at timestamptz,
  next_appointment timestamptz,
  package_total int,
  package_used int,
  total_count bigint
)
language sql stable security invoker set search_path = '' as $$
  with base as (
    select g.id as dog_id, g.name as dog_name, g.photo_path, c.id as client_id,
           c.first_name, c.last_name, c.phone, c.email, c.invited_at, c.activated_at,
           coalesce(g.archived_at, c.archived_at) as archived_at
      from public.dogs g
      join public.clients c on c.id = g.client_id
     where (
        coalesce(q, '') = ''
        or lower(c.first_name || ' ' || c.last_name || ' ' || coalesce(c.phone, '') || ' ' || coalesce(c.email, '')) like '%' || lower(q) || '%'
        or lower(g.name) like '%' || lower(q) || '%'
        or regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') like '%' || nullif(regexp_replace(q, '\D', '', 'g'), '') || '%'
     )
     and (
        filter = 'all'
        or (filter = 'active' and g.archived_at is null and c.archived_at is null)
        or (filter = 'archived' and (g.archived_at is not null or c.archived_at is not null))
        or (filter = 'pending' and c.activated_at is null and g.archived_at is null and c.archived_at is null)
     )
  )
  select b.dog_id, b.dog_name, b.photo_path, b.client_id, b.first_name, b.last_name, b.phone,
         b.email, b.invited_at, b.activated_at, b.archived_at,
         (select min(a.starts_at) from public.appointments a
           where a.dog_id = b.dog_id and a.starts_at >= now() and a.status in ('to_confirm', 'confirmed')),
         pk.sessions_count,
         (select count(*)::int from public.appointments a
           where a.package_id = pk.id and a.status = 'done'),
         count(*) over ()
    from base b
    left join lateral (
      select p.id, p.sessions_count from public.packages p
       where p.dog_id = b.dog_id order by p.purchase_date desc, p.created_at desc limit 1
    ) pk on true
   order by b.first_name, b.dog_name
   limit greatest(1, least(lim, 100)) offset greatest(0, off);
$$;
revoke execute on function public.search_duos(text, text, int, int) from public, anon;
grant execute on function public.search_duos(text, text, int, int) to authenticated;
