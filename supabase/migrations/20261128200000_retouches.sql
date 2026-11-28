-- =====================================================================
-- Retouches de l'espace privé (client + administratrice)
-- notifications in-app, demandes du client (correction, annulation, suite,
-- réévaluation), demandes de contact du site, paiements, catalogue,
-- publication programmée, fiches rédigées en ligne, favoris, médias par
-- étape, « Attitude de l'humain » masquable, coordonnées modifiables.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Préférences client : visite guidée, dernière visite des ressources
-- ---------------------------------------------------------------------
alter table public.client_preferences
  add column if not exists tour_done_at timestamptz,
  add column if not exists resources_seen_at timestamptz;

alter table public.clients
  add column if not exists contact_preference text check (contact_preference in ('phone', 'sms', 'email', 'any'));

-- ---------------------------------------------------------------------
-- Ressources : fiche rédigée en ligne (blocs), favoris, médias par étape
-- ---------------------------------------------------------------------
alter table public.resources add column if not exists content jsonb not null default '[]'::jsonb;
alter table public.resources drop constraint if exists resources_kind_check;
alter table public.resources add constraint resources_kind_check check (kind in ('pdf', 'video', 'image', 'link', 'article'));

create table public.resource_favorites (
  client_id uuid not null references public.clients (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (client_id, resource_id)
);

alter table public.exercise_template_steps
  add column if not exists media_resource_id uuid references public.resources (id) on delete set null;

-- ---------------------------------------------------------------------
-- « Attitude de l'humain » : sortie de duo_problems, masquée par défaut
-- (une colonne ne peut pas être cachée ligne par ligne par la RLS : table à part)
-- ---------------------------------------------------------------------
create table public.duo_problem_private (
  problem_id uuid primary key references public.duo_problems (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  human_attitude text,
  visible_to_client boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.duo_problem_private (problem_id, dog_id, human_attitude)
select id, dog_id, human_attitude from public.duo_problems where coalesce(human_attitude, '') <> '';
alter table public.duo_problems drop column human_attitude;

-- Réévaluations de la charge mentale par le client (au plus une par semaine et par problématique)
create table public.problem_checkins (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.duo_problems (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  value smallint not null check (value between 1 and 10),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index problem_checkins_idx on public.problem_checkins (problem_id, created_at desc);

-- ---------------------------------------------------------------------
-- Demandes du client vers Amandine (fil « À traiter »)
-- ---------------------------------------------------------------------
create table public.client_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  dog_id uuid references public.dogs (id) on delete cascade,
  kind text not null check (kind in ('correction', 'cancellation', 'renewal', 'checkin', 'contact_update')),
  appointment_id uuid references public.appointments (id) on delete set null,
  body text check (char_length(body) <= 4000),
  availability text check (char_length(availability) <= 1000),
  status text not null default 'new' check (status in ('new', 'done')),
  outcome text,
  admin_note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index client_requests_status_idx on public.client_requests (status, created_at desc);
create index client_requests_client_idx on public.client_requests (client_id, created_at desc);

-- ---------------------------------------------------------------------
-- Notifications dans l'application (cloche)
-- ---------------------------------------------------------------------
create table public.client_notifications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  dog_id uuid references public.dogs (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  url text,
  section text,
  dedupe_key text unique,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index client_notifications_idx on public.client_notifications (client_id, created_at desc);

-- ---------------------------------------------------------------------
-- Demandes de contact du site public (jamais perdues, même sans Resend)
-- ---------------------------------------------------------------------
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  address text,
  dog_name text,
  dog_breed text,
  dog_age text,
  dog_sex text,
  dog_neutered boolean,
  services text[] not null default '{}',
  message text,
  availability jsonb not null default '[]'::jsonb,
  source text,
  consent_at timestamptz,
  status text not null default 'new' check (status in ('new', 'in_progress', 'converted', 'closed')),
  notes text,
  email_status text,
  client_id uuid references public.clients (id) on delete set null,
  dog_id uuid references public.dogs (id) on delete set null,
  last_contact_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index contact_requests_status_idx on public.contact_requests (status, created_at desc);

alter table public.settings
  add column if not exists contact_retention_years int not null default 3 check (contact_retention_years between 1 and 10);

-- ---------------------------------------------------------------------
-- Paiements : forfaits et séances hors forfait (bilan, séance individuelle)
-- ---------------------------------------------------------------------
alter table public.packages
  add column if not exists payment_status text not null default 'pending' check (payment_status in ('pending', 'paid')),
  add column if not exists paid_at date,
  add column if not exists catalog_id uuid;
alter table public.appointments
  add column if not exists price_cents int check (price_cents >= 0),
  add column if not exists payment_status text check (payment_status in ('pending', 'paid')),
  add column if not exists paid_at date,
  add column if not exists payment_method text check (payment_method in ('cash', 'transfer', 'card'));

-- Catalogue des prestations (aligné sur la page Services & tarifs)
create table public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('bilan', 'seance', 'forfait')),
  title text not null,
  sessions_count int not null default 1 check (sessions_count > 0),
  price_cents int not null check (price_cents >= 0),
  discount_pct int not null default 0 check (discount_pct between 0 and 90),
  description text,
  highlighted boolean not null default false,
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.service_catalog (kind, title, sessions_count, price_cents, discount_pct, description, highlighted, position) values
  ('bilan', 'Bilan comportemental', 1, 5000, 0, 'Premier rendez-vous à domicile, avant tout accompagnement.', false, 1),
  ('seance', 'Séance individuelle', 1, 5000, 0, 'Une séance à l''unité.', false, 2),
  ('forfait', 'Découverte', 3, 15000, 0, 'Pour démarrer ou traiter une problématique ciblée.', false, 3),
  ('forfait', 'Accompagnement', 5, 23800, 5, 'Le plus choisi, pour un travail de fond, structuré et progressif.', true, 4),
  ('forfait', 'Sérénité', 8, 36000, 10, 'Pour un suivi complet et progressif dans la durée.', false, 5),
  ('forfait', 'Approfondi', 10, 42500, 15, 'Pour les cas complexes ou un suivi long terme (chiot, rééducation).', false, 6);
alter table public.packages add constraint packages_catalog_fk foreign key (catalog_id) references public.service_catalog (id) on delete set null;

-- ---------------------------------------------------------------------
-- Comptes rendus : publication programmée
-- ---------------------------------------------------------------------
alter table public.session_reports add column if not exists scheduled_publish_at timestamptz;

-- ---------------------------------------------------------------------
-- Secrets administratrice (jeton de l'agenda ICS) : jamais lisibles par un client
-- ---------------------------------------------------------------------
create table public.admin_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
insert into public.admin_secrets (key, value) values ('ics_token', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

-- =====================================================================
-- Triggers
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array['duo_problem_private', 'client_requests', 'contact_requests', 'service_catalog'] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function private.touch()', t, t);
  end loop;
  foreach t in array array['duo_problem_private', 'client_requests', 'contact_requests', 'service_catalog'] loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function private.audit_row()', t, t);
  end loop;
end;
$$;

-- Le client ne fait que créer une demande : statut, issue et note restent à Amandine.
create or replace function private.guard_client_request()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
    if tg_op = 'UPDATE' then
      return old;
    end if;
    new.status := 'new';
    new.outcome := null;
    new.admin_note := null;
    new.handled_at := null;
    new.created_by := (select auth.uid());
    new.client_id := private.my_client_id();
    if new.kind = 'contact_update' and coalesce(current_setting('nova.contact_update', true), '') <> '1' then
      raise exception 'Type de demande réservé' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger client_requests_guard before insert or update on public.client_requests
  for each row execute function private.guard_client_request();

-- Le client ne peut que marquer une notification comme lue.
create or replace function private.guard_notification()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
    new.client_id := old.client_id;
    new.kind := old.kind;
    new.title := old.title;
    new.body := old.body;
    new.url := old.url;
    new.dog_id := old.dog_id;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
create trigger client_notifications_guard before update on public.client_notifications
  for each row execute function private.guard_notification();

-- =====================================================================
-- RLS
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'resource_favorites', 'duo_problem_private', 'problem_checkins', 'client_requests', 'client_notifications',
    'contact_requests', 'service_catalog', 'admin_secrets'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t || '_admin_all', t
    );
  end loop;
end;
$$;
-- contact_requests, service_catalog, admin_secrets : admin uniquement (le site écrit par la route serveur).

create policy favorites_self on public.resource_favorites
  for all to authenticated
  using (client_id = (select private.my_client_id()))
  with check (client_id = (select private.my_client_id()));

create policy problem_private_client_read on public.duo_problem_private
  for select to authenticated using (visible_to_client and private.owns_dog(dog_id));

create policy checkins_client_read on public.problem_checkins
  for select to authenticated using (private.owns_dog(dog_id));
create policy checkins_client_insert on public.problem_checkins
  for insert to authenticated with check (
    private.owns_dog(dog_id)
    and exists (select 1 from public.duo_problems p where p.id = problem_id and p.dog_id = problem_checkins.dog_id)
    and not exists (
      select 1 from public.problem_checkins c
       where c.problem_id = problem_checkins.problem_id and c.created_at > now() - interval '6 days'
    )
  );

create policy requests_client_read on public.client_requests
  for select to authenticated using (client_id = (select private.my_client_id()));
create policy requests_client_insert on public.client_requests
  for insert to authenticated with check (
    (dog_id is null or private.owns_dog(dog_id))
    and (appointment_id is null or exists (select 1 from public.appointments a where a.id = appointment_id and private.owns_dog(a.dog_id)))
  );

create policy notifications_client_read on public.client_notifications
  for select to authenticated using (client_id = (select private.my_client_id()));
create policy notifications_client_update on public.client_notifications
  for update to authenticated using (client_id = (select private.my_client_id())) with check (client_id = (select private.my_client_id()));

-- Ressources : visibles aussi via un média d'étape d'un modèle visible
drop policy if exists resources_client_read on public.resources;
create policy resources_client_read on public.resources
  for select to authenticated using (
    published and (
      visibility = 'all'
      or exists (select 1 from public.resource_assignments ra where ra.resource_id = resources.id and private.owns_dog(ra.dog_id))
      or exists (select 1 from public.duo_exercises x where x.resource_id = resources.id and private.exercise_visible(x.id))
      or exists (select 1 from public.exercise_template_media tm where tm.resource_id = resources.id and private.template_visible(tm.template_id))
      or exists (select 1 from public.exercise_template_steps st where st.media_resource_id = resources.id and private.template_visible(st.template_id))
      or exists (select 1 from public.exercise_templates tp where tp.resource_id = resources.id and private.template_visible(tp.id))
      or exists (select 1 from public.session_reports s where s.troubleshooting_resource_id = resources.id and s.status = 'published' and private.owns_dog(s.dog_id))
    )
  );

revoke all on all tables in schema public from anon;

-- =====================================================================
-- RPC : le client met à jour ses coordonnées (téléphone, adresse, préférence)
-- Amandine est prévenue (fil « À traiter ») et le changement est historisé.
-- =====================================================================
create or replace function public.update_my_contact(p_phone text, p_address text, p_preference text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_client_id();
  before record;
begin
  if me is null or private.is_admin() then
    raise exception 'Action réservée au client' using errcode = '42501';
  end if;
  if p_preference is not null and p_preference not in ('phone', 'sms', 'email', 'any') then
    raise exception 'Préférence invalide' using errcode = '22023';
  end if;
  select phone, address, contact_preference into before from public.clients where id = me;
  update public.clients
     set phone = nullif(left(trim(coalesce(p_phone, '')), 40), ''),
         address = nullif(left(trim(coalesce(p_address, '')), 300), ''),
         contact_preference = p_preference
   where id = me;
  if before.phone is distinct from nullif(left(trim(coalesce(p_phone, '')), 40), '')
     or before.address is distinct from nullif(left(trim(coalesce(p_address, '')), 300), '')
     or before.contact_preference is distinct from p_preference then
    perform set_config('nova.contact_update', '1', true);
    insert into public.client_requests (client_id, kind, body, status, created_by)
    values (me, 'contact_update',
      'Coordonnées mises à jour par le client : téléphone « ' || coalesce(p_phone, '') || ' », adresse « ' || coalesce(p_address, '') || ' », préférence « ' || coalesce(p_preference, 'non précisée') || ' ».',
      'new', (select auth.uid()));
  end if;
end;
$$;
revoke execute on function public.update_my_contact(text, text, text) from public, anon;
grant execute on function public.update_my_contact(text, text, text) to authenticated;
