-- =====================================================================
-- Rubrique « Mes exercices »
-- Remplace homework / homework_checks par un vrai modèle d'exercices :
--   bibliothèque (modèles, niveaux, étapes, médias), instances par duo,
--   historique des changements, journal d'entraînement (hors ligne
--   idempotent), échanges avec Amandine, pauses, rappels, push.
-- Migration des données existantes SANS PERTE (mêmes identifiants).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Réglages et foyer
-- ---------------------------------------------------------------------
alter table public.settings
  add column if not exists response_delay_text text not null default 'Amandine vous répond généralement sous 48 h. Ce n''est pas une messagerie en temps réel.',
  add column if not exists admin_digest_enabled boolean not null default true,
  add column if not exists admin_digest_hour smallint not null default 19 check (admin_digest_hour between 0 and 23),
  add column if not exists admin_block_email boolean not null default true;

-- Membres du foyer qui peuvent s'entraîner (« Fait par »)
alter table public.dogs add column if not exists household_members text[] not null default '{}';

-- Les journaux de notification acceptent le canal push
alter table public.notification_log drop constraint if exists notification_log_channel_check;
alter table public.notification_log add constraint notification_log_channel_check check (channel in ('email', 'sms', 'push'));

-- ---------------------------------------------------------------------
-- Bibliothèque d'exercices (modèles)
-- ---------------------------------------------------------------------
create table public.exercise_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  objective text,
  why text,
  equipment text[] not null default '{}',
  setup text,
  success_criteria text,
  common_mistakes text,
  stress_signals text,
  stop_if text,
  easier_variant text,
  harder_variant text,
  frequency_type text not null default 'daily' check (frequency_type in ('daily', 'weekly', 'walk', 'situation')),
  frequency_target smallint not null default 1 check (frequency_target between 1 and 14),
  duration_minutes smallint check (duration_minutes between 1 and 180),
  resource_id uuid references public.resources (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_example boolean not null default false,
  is_demo boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index exercise_templates_status_idx on public.exercise_templates (status, category);

create table public.exercise_template_levels (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.exercise_templates (id) on delete cascade,
  position int not null default 1,
  name text not null default 'Nouveau niveau',
  context text,
  advance_criteria text,
  back_criteria text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index exercise_template_levels_idx on public.exercise_template_levels (template_id, position);

create table public.exercise_template_steps (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.exercise_templates (id) on delete cascade,
  position int not null default 1,
  body text not null default '',
  tip text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index exercise_template_steps_idx on public.exercise_template_steps (template_id, position);

-- Médias réutilisables : ils vivent dans « resources » (PDF, vidéo, photo, lien).
create table public.exercise_template_media (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.exercise_templates (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  position int not null default 1,
  created_at timestamptz not null default now(),
  unique (template_id, resource_id)
);

-- ---------------------------------------------------------------------
-- Exercices d'un duo (instances)
-- ---------------------------------------------------------------------
create table public.duo_exercises (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  template_id uuid references public.exercise_templates (id) on delete set null,
  report_id uuid references public.session_reports (id) on delete cascade,
  title text not null,
  instructions text,
  category text,
  frequency_type text not null default 'daily' check (frequency_type in ('daily', 'weekly', 'walk', 'situation')),
  frequency_target smallint not null default 1 check (frequency_target between 1 and 14),
  frequency_label text,
  duration_minutes smallint check (duration_minutes between 1 and 180),
  duration_label text,
  current_level smallint check (current_level between 1 and 30),
  level_label text,
  resource_id uuid references public.resources (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'paused', 'done')),
  start_date date not null default ((now() at time zone 'Europe/Paris')::date),
  end_date date,
  closed_at timestamptz,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index duo_exercises_dog_idx on public.duo_exercises (dog_id, status);
create index duo_exercises_report_idx on public.duo_exercises (report_id, position);
create index duo_exercises_template_idx on public.duo_exercises (template_id);

-- Historique des changements (niveau, fréquence, statut…), écrit par trigger.
create table public.duo_exercise_changes (
  id bigint generated always as identity primary key,
  exercise_id uuid not null references public.duo_exercises (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  field text not null,
  old_value jsonb,
  new_value jsonb,
  actor uuid,
  created_at timestamptz not null default now()
);
create index duo_exercise_changes_idx on public.duo_exercise_changes (exercise_id, created_at desc);

-- Jours choisis par le client pour un exercice « X fois par semaine ».
create table public.exercise_day_plans (
  exercise_id uuid primary key references public.duo_exercises (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  weekdays smallint[] not null default '{}' check (weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- Journal d'entraînement : une ligne par emplacement coché (jour, créneau).
create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.duo_exercises (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  day date not null,
  slot smallint not null default 1 check (slot between 1 and 50),
  source text not null default 'check' check (source in ('check', 'guided', 'walk', 'situation', 'admin')),
  feeling text check (feeling in ('easy', 'mixed', 'hard')),
  note text check (char_length(note) <= 2000),
  done_by text check (char_length(done_by) <= 60),
  media_path text,
  media_kind text check (media_kind in ('image', 'video')),
  op_id uuid unique,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  unique (exercise_id, day, slot)
);
create index exercise_logs_dog_day_idx on public.exercise_logs (dog_id, day);
create index exercise_logs_media_idx on public.exercise_logs (media_path) where media_path is not null;

-- Échanges entre deux séances : « Ça bloque », « Montrer à Amandine », demande de niveau.
create table public.exercise_threads (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.duo_exercises (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  kind text not null check (kind in ('blocked', 'show', 'level_request')),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  decision text check (decision in ('approved', 'declined')),
  admin_read_at timestamptz,
  client_read_at timestamptz,
  resolved_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index exercise_threads_dog_idx on public.exercise_threads (dog_id, created_at desc);
create index exercise_threads_open_idx on public.exercise_threads (status, kind) where status = 'open';

create table public.exercise_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.exercise_threads (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  author_role text not null default 'client' check (author_role in ('client', 'admin')),
  author_id uuid default auth.uid(),
  body text check (char_length(body) <= 4000),
  media_path text,
  media_kind text check (media_kind in ('image', 'video')),
  created_at timestamptz not null default now(),
  check (body is not null or media_path is not null)
);
create index exercise_messages_thread_idx on public.exercise_messages (thread_id, created_at);
create index exercise_messages_media_idx on public.exercise_messages (media_path) where media_path is not null;

-- Pauses (chien malade, vacances, chaleurs) : n'interrompent pas la série.
create table public.duo_pauses (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text check (char_length(reason) <= 200),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 90)
);
create index duo_pauses_dog_idx on public.duo_pauses (dog_id, start_date);

-- Rappels d'entraînement choisis par le client.
create table public.reminder_preferences (
  client_id uuid primary key references public.clients (id) on delete cascade,
  enabled boolean not null default false,
  at_time text not null default '18:00' check (at_time ~ '^([01][0-9]|2[0-3]):(00|15|30|45)$'),
  weekdays smallint[] not null default '{1,2,3,4,5,6,7}' check (weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  via_push boolean not null default true,
  via_email boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  failures smallint not null default 0,
  last_success_at timestamptz,
  created_at timestamptz not null default now()
);
create index push_subscriptions_client_idx on public.push_subscriptions (client_id);

-- Jalons : passages de niveau (validés par Amandine) et lien vers l'exercice.
alter table public.milestones drop constraint if exists milestones_kind_check;
alter table public.milestones add constraint milestones_kind_check check (kind in ('win', 'auto', 'level'));
alter table public.milestones add column if not exists exercise_id uuid references public.duo_exercises (id) on delete set null;

-- =====================================================================
-- Migration des données existantes (aucune perte, mêmes identifiants)
-- =====================================================================
create or replace function private.freq_type(f text)
returns text language sql immutable set search_path = '' as $$
  select case
    when f is null then 'daily'
    when lower(f) ~ 'balade|promenade|sortie' and lower(f) !~ 'semaine' then 'walk'
    when lower(f) ~ 'semaine' then 'weekly'
    when lower(f) ~ 'situation|quand|chaque fois' then 'situation'
    else 'daily'
  end;
$$;

create or replace function private.freq_target(f text)
returns smallint language sql immutable set search_path = '' as $$
  select greatest(1, least(14, coalesce(nullif(substring(coalesce(f, '') from '(\d+)'), '')::int, 1)))::smallint;
$$;

-- Modèles d'exercices : templates(kind = exercise) -> exercise_templates
insert into public.exercise_templates (id, title, objective, resource_id, frequency_type, frequency_target, duration_minutes, status, is_demo, position, created_at, updated_at, updated_by)
select t.id, t.title, t.body, t.resource_id, private.freq_type(t.frequency), private.freq_target(t.frequency),
       nullif(substring(coalesce(t.duration, '') from '(\d+)'), '')::smallint,
       'published', t.is_demo, t.position, t.created_at, t.updated_at, t.updated_by
  from public.templates t
 where t.kind = 'exercise';
insert into public.exercise_template_levels (template_id, position, name)
select t.id, 1, t.level from public.templates t where t.kind = 'exercise' and coalesce(t.level, '') <> '';
delete from public.templates where kind = 'exercise';

-- Devoirs -> exercices du duo
insert into public.duo_exercises (
  id, dog_id, report_id, title, instructions, frequency_type, frequency_target, frequency_label,
  duration_minutes, duration_label, level_label, resource_id, status, start_date, end_date, closed_at,
  position, created_at, updated_at, updated_by
)
select h.id, h.dog_id, h.report_id, h.title, h.description,
       private.freq_type(h.frequency), private.freq_target(h.frequency), h.frequency,
       nullif(substring(coalesce(h.duration, '') from '(\d+)'), '')::smallint, h.duration, h.level, h.resource_id,
       case when h.end_date is not null and h.end_date < (now() at time zone 'Europe/Paris')::date then 'done' else 'active' end,
       h.start_date, h.end_date,
       case when h.end_date is not null and h.end_date < (now() at time zone 'Europe/Paris')::date then (h.end_date + 1)::timestamptz end,
       h.position, h.created_at, h.updated_at, h.updated_by
  from public.homework h;

-- Coches -> journal (une coche = le créneau 1 du jour)
insert into public.exercise_logs (exercise_id, dog_id, day, slot, source, created_by, created_at)
select c.homework_id, c.dog_id, c.day, 1, 'check', c.checked_by, c.created_at
  from public.homework_checks c;

-- La politique de lecture des ressources dépend de homework : on la remplace avant de supprimer.
drop policy if exists resources_client_read on public.resources;
drop table public.homework_checks;
drop table public.homework;

-- =====================================================================
-- Fonctions d'aide
-- =====================================================================
-- Un exercice est visible du client si le duo est le sien et, quand il vient
-- d'un compte rendu, si celui-ci est publié.
create or replace function private.exercise_visible(e uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.duo_exercises x
     where x.id = e
       and private.owns_dog(x.dog_id)
       and (x.report_id is null or private.report_visible(x.report_id))
  );
$$;

-- Un modèle est visible du client s'il est publié ET utilisé par l'un de ses exercices visibles.
create or replace function private.template_visible(t uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.exercise_templates tp
      join public.duo_exercises x on x.template_id = tp.id
     where tp.id = t
       and tp.status = 'published'
       and private.owns_dog(x.dog_id)
       and (x.report_id is null or private.report_visible(x.report_id))
  );
$$;

-- Un exercice est ouvert aux coches du client (visible et actif).
create or replace function private.exercise_loggable(e uuid, d uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.duo_exercises x
     where x.id = e and x.dog_id = d and x.status = 'active'
       and private.owns_dog(x.dog_id)
       and (x.report_id is null or private.report_visible(x.report_id))
  );
$$;

create or replace function private.thread_owned(t uuid, d uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.exercise_threads th where th.id = t and th.dog_id = d and private.owns_dog(th.dog_id));
$$;

grant execute on function private.exercise_visible(uuid), private.template_visible(uuid),
  private.exercise_loggable(uuid, uuid), private.thread_owned(uuid, uuid) to authenticated, service_role;

-- =====================================================================
-- Triggers : updated_at, audit, historique, garde-fous
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'exercise_templates', 'exercise_template_levels', 'exercise_template_steps', 'duo_exercises',
    'exercise_day_plans', 'exercise_logs', 'exercise_threads', 'reminder_preferences'
  ] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function private.touch()', t, t);
  end loop;
  foreach t in array array['exercise_templates', 'duo_exercises', 'duo_pauses'] loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function private.audit_row()', t, t);
  end loop;
end;
$$;

create or replace function private.track_exercise_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  k text;
  o jsonb := to_jsonb(old);
  n jsonb := to_jsonb(new);
begin
  foreach k in array array['current_level', 'level_label', 'frequency_type', 'frequency_target', 'duration_minutes', 'status', 'instructions', 'end_date'] loop
    if (o->k) is distinct from (n->k) then
      insert into public.duo_exercise_changes (exercise_id, dog_id, field, old_value, new_value, actor)
        values (new.id, new.dog_id, k, o->k, n->k, (select auth.uid()));
    end if;
  end loop;
  return new;
end;
$$;
create trigger duo_exercises_changes after update on public.duo_exercises
  for each row execute function private.track_exercise_change();

-- Le client ne peut modifier que le ressenti, la note, « fait par » et le média d'une coche.
create or replace function private.guard_exercise_log()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
    if tg_op = 'UPDATE' then
      new.exercise_id := old.exercise_id;
      new.dog_id := old.dog_id;
      new.day := old.day;
      new.slot := old.slot;
      new.op_id := old.op_id;
      new.created_by := old.created_by;
      new.created_at := old.created_at;
    else
      new.created_by := (select auth.uid());
      if new.source = 'admin' then new.source := 'check'; end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger exercise_logs_guard before insert or update on public.exercise_logs
  for each row execute function private.guard_exercise_log();

-- Le client ouvre un échange, et peut seulement le marquer comme lu de son côté.
create or replace function private.guard_thread()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
    if tg_op = 'UPDATE' then
      new.exercise_id := old.exercise_id;
      new.dog_id := old.dog_id;
      new.kind := old.kind;
      new.status := old.status;
      new.decision := old.decision;
      new.admin_read_at := old.admin_read_at;
      new.resolved_at := old.resolved_at;
      new.created_by := old.created_by;
    else
      new.status := 'open';
      new.decision := null;
      new.admin_read_at := null;
      new.resolved_at := null;
      new.created_by := (select auth.uid());
    end if;
  end if;
  return new;
end;
$$;
create trigger exercise_threads_guard before insert or update on public.exercise_threads
  for each row execute function private.guard_thread();

create or replace function private.guard_message()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
    new.author_role := 'client';
    new.author_id := (select auth.uid());
  end if;
  return new;
end;
$$;
create trigger exercise_messages_guard before insert on public.exercise_messages
  for each row execute function private.guard_message();

-- =====================================================================
-- RLS : activée partout. Admin : tout. Client : lecture de ses duos,
-- écriture uniquement de ses coches, messages, pauses, jours et rappels.
-- Il ne peut JAMAIS changer un niveau, une consigne ou un modèle.
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'exercise_templates', 'exercise_template_levels', 'exercise_template_steps', 'exercise_template_media',
    'duo_exercises', 'duo_exercise_changes', 'exercise_day_plans', 'exercise_logs', 'exercise_threads',
    'exercise_messages', 'duo_pauses', 'reminder_preferences', 'push_subscriptions'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t || '_admin_all', t
    );
  end loop;
end;
$$;

-- Modèles : publiés et utilisés par un exercice du client (jamais les brouillons)
create policy templates_client_read on public.exercise_templates
  for select to authenticated using (private.template_visible(id));
create policy template_levels_client_read on public.exercise_template_levels
  for select to authenticated using (private.template_visible(template_id));
create policy template_steps_client_read on public.exercise_template_steps
  for select to authenticated using (private.template_visible(template_id));
create policy template_media_client_read on public.exercise_template_media
  for select to authenticated using (private.template_visible(template_id));

-- Exercices du duo : lecture seule
create policy duo_exercises_client_read on public.duo_exercises
  for select to authenticated using (private.owns_dog(dog_id) and (report_id is null or private.report_visible(report_id)));

-- Historique des changements : réservé à l'admin (aucune policy client).

-- Jours choisis (X fois par semaine)
create policy day_plans_client_read on public.exercise_day_plans
  for select to authenticated using (private.owns_dog(dog_id));
create policy day_plans_client_insert on public.exercise_day_plans
  for insert to authenticated with check (private.exercise_loggable(exercise_id, dog_id));
create policy day_plans_client_update on public.exercise_day_plans
  for update to authenticated using (private.owns_dog(dog_id)) with check (private.exercise_loggable(exercise_id, dog_id));

-- Journal : le client coche (jamais dans le futur, rattrapage 30 jours)
create policy logs_client_read on public.exercise_logs
  for select to authenticated using (private.owns_dog(dog_id));
create policy logs_client_insert on public.exercise_logs
  for insert to authenticated with check (
    private.exercise_loggable(exercise_id, dog_id)
    and day <= private.paris_today() + 1
    and day >= private.paris_today() - 30
    and source <> 'admin'
  );
create policy logs_client_update on public.exercise_logs
  for update to authenticated using (private.owns_dog(dog_id) and day >= private.paris_today() - 30)
  with check (private.owns_dog(dog_id));
create policy logs_client_delete on public.exercise_logs
  for delete to authenticated using (private.owns_dog(dog_id) and day >= private.paris_today() - 30);

-- Échanges
create policy threads_client_read on public.exercise_threads
  for select to authenticated using (private.owns_dog(dog_id));
create policy threads_client_insert on public.exercise_threads
  for insert to authenticated with check (private.exercise_visible(exercise_id) and private.owns_dog(dog_id)
    and exists (select 1 from public.duo_exercises x where x.id = exercise_id and x.dog_id = exercise_threads.dog_id));
create policy threads_client_update on public.exercise_threads
  for update to authenticated using (private.owns_dog(dog_id)) with check (private.owns_dog(dog_id));
create policy messages_client_read on public.exercise_messages
  for select to authenticated using (private.owns_dog(dog_id));
create policy messages_client_insert on public.exercise_messages
  for insert to authenticated with check (private.thread_owned(thread_id, dog_id) and author_role = 'client');

-- Pauses
create policy pauses_client_read on public.duo_pauses
  for select to authenticated using (private.owns_dog(dog_id));
create policy pauses_client_insert on public.duo_pauses
  for insert to authenticated with check (private.owns_dog(dog_id) and start_date >= private.paris_today() - 7);
create policy pauses_client_update on public.duo_pauses
  for update to authenticated using (private.owns_dog(dog_id)) with check (private.owns_dog(dog_id));
create policy pauses_client_delete on public.duo_pauses
  for delete to authenticated using (private.owns_dog(dog_id));

-- Rappels
create policy reminders_self_read on public.reminder_preferences
  for select to authenticated using (client_id = (select private.my_client_id()));
create policy reminders_self_insert on public.reminder_preferences
  for insert to authenticated with check (client_id = (select private.my_client_id()));
create policy reminders_self_update on public.reminder_preferences
  for update to authenticated using (client_id = (select private.my_client_id())) with check (client_id = (select private.my_client_id()));

-- Abonnements push : chacun gère les siens
create policy push_self_read on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy push_self_insert on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()) and client_id = (select private.my_client_id()));
create policy push_self_delete on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Ressources : publiées, et visibles par tous OU attribuées / liées à un exercice / fiche « si ça bloque »
create policy resources_client_read on public.resources
  for select to authenticated using (
    published and (
      visibility = 'all'
      or exists (select 1 from public.resource_assignments ra where ra.resource_id = resources.id and private.owns_dog(ra.dog_id))
      or exists (select 1 from public.duo_exercises x where x.resource_id = resources.id and private.exercise_visible(x.id))
      or exists (
        select 1 from public.exercise_template_media tm
         where tm.resource_id = resources.id and private.template_visible(tm.template_id)
      )
      or exists (select 1 from public.exercise_templates tp where tp.resource_id = resources.id and private.template_visible(tp.id))
      or exists (select 1 from public.session_reports s where s.troubleshooting_resource_id = resources.id and s.status = 'published' and private.owns_dog(s.dog_id))
    )
  );

revoke all on all tables in schema public from anon;

-- =====================================================================
-- Coche idempotente (file d'attente hors ligne)
-- Un même op_id rejoué ne crée jamais de doublon ; un même (jour, créneau)
-- met à jour le ressenti au lieu d'échouer. Les exercices « en situation »
-- reçoivent le créneau suivant automatiquement.
-- SECURITY INVOKER : la RLS s'applique comme pour une écriture directe.
-- =====================================================================
create or replace function public.log_exercise(
  p_op uuid,
  p_exercise uuid,
  p_day date,
  p_slot int default null,
  p_source text default 'check',
  p_feeling text default null,
  p_note text default null,
  p_done_by text default null
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_dog uuid;
  v_type text;
  v_slot int;
begin
  select l.id into v_id from public.exercise_logs l where l.op_id = p_op;
  if v_id is not null then
    return v_id;
  end if;
  select x.dog_id, x.frequency_type into v_dog, v_type from public.duo_exercises x where x.id = p_exercise;
  if v_dog is null then
    raise exception 'Exercice introuvable' using errcode = 'P0002';
  end if;
  if v_type = 'situation' or p_slot is null then
    select coalesce(max(l.slot), 0) + 1 into v_slot from public.exercise_logs l where l.exercise_id = p_exercise and l.day = p_day;
  else
    v_slot := p_slot;
  end if;
  insert into public.exercise_logs (exercise_id, dog_id, day, slot, source, feeling, note, done_by, op_id)
  values (p_exercise, v_dog, p_day, v_slot, coalesce(p_source, 'check'), p_feeling, nullif(p_note, ''), nullif(p_done_by, ''), p_op)
  on conflict (exercise_id, day, slot) do update
     set feeling = coalesce(excluded.feeling, public.exercise_logs.feeling),
         note = coalesce(excluded.note, public.exercise_logs.note),
         done_by = coalesce(excluded.done_by, public.exercise_logs.done_by),
         source = case when excluded.source = 'guided' then 'guided' else public.exercise_logs.source end
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.log_exercise(uuid, uuid, date, int, text, text, text, text) from public, anon;
grant execute on function public.log_exercise(uuid, uuid, date, int, text, text, text, text) to authenticated;

-- =====================================================================
-- Storage : médias clients des exercices dans {dog_id}/exercises/
-- (bucket privé « media », URLs signées, limite VIDEO_MAX_MB côté client)
-- =====================================================================
create policy storage_exercise_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = 'exercises'
    and private.owns_dog(private.try_uuid((storage.foldername(name))[1]))
  );
create policy storage_exercise_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = 'exercises'
    and private.owns_dog(private.try_uuid((storage.foldername(name))[1]))
  );
create policy storage_exercise_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[2] = 'exercises'
    and owner_id = (select auth.uid())::text
  );
