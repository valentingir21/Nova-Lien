-- =====================================================================
-- NOVA LIEN : schéma de l'espace privé
-- Toutes les dates en timestamptz, affichage en Europe/Paris côté app.
-- Règle de sécurité : ce qui est éditable par le client et ce qui est
-- réservé à l'administratrice vit dans des tables différentes.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Clients (fiche propriétaire, rédigée par Amandine)
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  email text,
  phone text,
  address text,
  housing text,                 -- appartement / maison / maison avec jardin…
  household text,               -- adultes, enfants et âges, autres animaux
  daily_caregiver text,
  first_dog boolean,
  discovery_source text,
  previous_educator text,
  recent_changes text,
  bilan_date date,
  invited_at timestamptz,
  activated_at timestamptz,
  archived_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create unique index clients_email_key on public.clients (lower(email)) where email is not null;
create index clients_archived_idx on public.clients (archived_at);
create index clients_search_idx on public.clients
  using gin ((lower(first_name || ' ' || last_name || ' ' || coalesce(phone, '') || ' ' || coalesce(email, ''))) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------
-- Profils (1 par compte Auth)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'client' check (role in ('admin', 'client')),
  client_id uuid unique references public.clients (id) on delete set null,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Préférences et consentement : écrits par le client lui-même
-- ---------------------------------------------------------------------
create table public.client_preferences (
  client_id uuid primary key references public.clients (id) on delete cascade,
  notify_email boolean not null default true,
  notify_sms boolean not null default false,
  rgpd_consent_at timestamptz,
  rgpd_consent_version text,
  onboarded_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- Chiens (= un dossier « duo » par chien), carte d'identité
-- ---------------------------------------------------------------------
create table public.dogs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null,
  sex text check (sex in ('male', 'female')),
  sterilized boolean,
  breed text,
  birth_date date,
  age_text text,
  adoption_age text,
  weight text,
  health text,
  vet text,
  dislikes text,
  photo_path text,
  development jsonb not null default '{}'::jsonb,   -- origine, maman, fratrie
  life_rules jsonb not null default '{}'::jsonb,    -- nourriture, espace, contacts
  needs jsonb not null default '{}'::jsonb,         -- besoins / dépenses
  basics jsonb not null default '{}'::jsonb,        -- bases éducatives
  vet_check_needed boolean,                         -- section problématiques
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index dogs_client_idx on public.dogs (client_id);
create index dogs_name_trgm_idx on public.dogs using gin (lower(name) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------
-- Problématiques (lignes du tableau)
-- ---------------------------------------------------------------------
create table public.duo_problems (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  problem text not null default '',
  since text,
  situations text,
  actions_taken text,
  human_attitude text,
  mental_load smallint check (mental_load between 1 and 10),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index duo_problems_dog_idx on public.duo_problems (dog_id, position);

-- ---------------------------------------------------------------------
-- Objectifs (rédigés par Amandine ET le client)
-- ---------------------------------------------------------------------
create table public.duo_objectives (
  dog_id uuid primary key references public.dogs (id) on delete cascade,
  love_text text,
  three_words text,
  feelings text[] not null default '{}',
  feelings_other text,
  priorities text[] not null default '{}',
  priorities_other text,
  burden text,
  worries text,
  expectations text[] not null default '{}',
  expectations_other text,
  top_expectation text,
  commitment text[] not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- Notes privées du duo (admin uniquement)
-- ---------------------------------------------------------------------
create table public.private_notes (
  dog_id uuid primary key references public.dogs (id) on delete cascade,
  observations jsonb not null default '{}'::jsonb,
  free_text text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- Forfaits
-- ---------------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  title text not null,
  purchase_date date not null default current_date,
  sessions_count int not null check (sessions_count > 0),
  amount_cents int not null default 0 check (amount_cents >= 0),
  payment_method text check (payment_method in ('cash', 'transfer', 'card')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index packages_dog_idx on public.packages (dog_id, purchase_date);

-- ---------------------------------------------------------------------
-- Lieux enregistrés (admin)
-- ---------------------------------------------------------------------
create table public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'public' check (kind in ('client_home', 'enclosed', 'outdoor', 'public')),
  address text,
  gps_url text,
  instructions text,
  archived_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- Rendez-vous
-- ---------------------------------------------------------------------
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  package_id uuid references public.packages (id) on delete set null,
  starts_at timestamptz not null,
  duration_min int not null default 60 check (duration_min > 0),
  type text not null default 'suivi' check (type in ('bilan', 'suivi', 'exterieur', 'rappel', 'bilan_fin', 'autre')),
  status text not null default 'to_confirm' check (status in ('to_confirm', 'confirmed', 'done', 'cancelled', 'postponed')),
  place_id uuid references public.places (id) on delete set null,
  place_kind text check (place_kind in ('client_home', 'enclosed', 'outdoor', 'public')),
  place_label text,
  place_address text,
  gps_url text,
  equipment text[] not null default '{}',
  pre_instructions text,
  confirmed_at timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index appointments_dog_idx on public.appointments (dog_id, starts_at);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_status_idx on public.appointments (status);

-- ---------------------------------------------------------------------
-- Ressources (fiches, vidéos…)
-- ---------------------------------------------------------------------
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  kind text not null check (kind in ('pdf', 'video', 'image', 'link')),
  storage_path text,
  external_url text,
  visibility text not null default 'all' check (visibility in ('all', 'selected')),
  is_troubleshooting boolean not null default false,  -- « Pourquoi ça ne fonctionne pas ? »
  published boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table public.resource_assignments (
  resource_id uuid not null references public.resources (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (resource_id, dog_id)
);
create index resource_assignments_dog_idx on public.resource_assignments (dog_id);

-- ---------------------------------------------------------------------
-- Comptes rendus de séance
-- ---------------------------------------------------------------------
create table public.session_reports (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  appointment_id uuid unique references public.appointments (id) on delete set null,
  session_number int,
  session_total int,
  session_date timestamptz not null default now(),
  place_label text,
  attendees text,
  mood_energy smallint check (mood_energy between 1 and 10),
  stress_level text check (stress_level in ('low', 'medium', 'high')),
  context text,
  goal text,
  worked_themes text[] not null default '{}',
  worked_details text,
  wins text,
  vigilance text,
  observations text,
  equipment text,
  troubleshooting_resource_id uuid references public.resources (id) on delete set null,
  next_appointment_id uuid references public.appointments (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index session_reports_dog_idx on public.session_reports (dog_id, session_date desc);
create index session_reports_status_idx on public.session_reports (status);

create table public.report_private_notes (
  report_id uuid primary key references public.session_reports (id) on delete cascade,
  content text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- Devoirs et coches quotidiennes
-- ---------------------------------------------------------------------
create table public.homework (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.session_reports (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  title text not null,
  description text,
  resource_id uuid references public.resources (id) on delete set null,
  level text,
  frequency text,
  duration text,
  start_date date not null default current_date,
  end_date date,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index homework_report_idx on public.homework (report_id, position);
create index homework_dog_idx on public.homework (dog_id);

create table public.homework_checks (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homework (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  day date not null,
  checked_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (homework_id, day)
);
create index homework_checks_dog_day_idx on public.homework_checks (dog_id, day);

-- ---------------------------------------------------------------------
-- Retour du propriétaire (1 par compte rendu)
-- ---------------------------------------------------------------------
create table public.client_feedback (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.session_reports (id) on delete cascade,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  rating smallint check (rating between 1 and 10),
  between_text text,
  exercises_done text,
  difficulties text,
  questions text,
  submitted_at timestamptz,
  read_by_admin_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index client_feedback_unread_idx on public.client_feedback (read_by_admin_at) where submitted_at is not null;

-- ---------------------------------------------------------------------
-- Médias (photos, vidéos, liens vidéo)
-- ---------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  report_id uuid references public.session_reports (id) on delete set null,
  feedback_id uuid references public.client_feedback (id) on delete cascade,
  kind text not null check (kind in ('image', 'video', 'link')),
  storage_path text,
  external_url text,
  caption text,
  visible_to_client boolean not null default true,
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (storage_path is not null or external_url is not null)
);
create index media_dog_idx on public.media (dog_id, created_at desc);
create index media_report_idx on public.media (report_id);
create index media_path_idx on public.media (storage_path);

-- ---------------------------------------------------------------------
-- Modèles (exercices et phrases types)
-- ---------------------------------------------------------------------
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('exercise', 'phrase')),
  section text,            -- pour les phrases : context, goal, worked, wins, vigilance, observations
  title text not null,
  body text,
  resource_id uuid references public.resources (id) on delete set null,
  level text,
  frequency text,
  duration text,
  position int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- Petites victoires (frise de progression)
-- ---------------------------------------------------------------------
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.dogs (id) on delete cascade,
  report_id uuid references public.session_reports (id) on delete cascade,
  day date not null default current_date,
  title text not null,
  description text,
  kind text not null default 'win' check (kind in ('win', 'auto')),
  auto_key text,           -- évite les doublons des jalons automatiques
  created_at timestamptz not null default now(),
  unique (dog_id, auto_key)
);
create index milestones_dog_idx on public.milestones (dog_id, day);

-- ---------------------------------------------------------------------
-- Témoignages
-- ---------------------------------------------------------------------
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete cascade,
  dog_id uuid references public.dogs (id) on delete set null,
  author_name text not null,
  dog_name text,
  content text not null,
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index testimonials_status_idx on public.testimonials (status, published_at desc);

-- ---------------------------------------------------------------------
-- Réglages (ligne unique)
-- ---------------------------------------------------------------------
create table public.settings (
  id int primary key default 1 check (id = 1),
  cancellation_policy text not null default
    'Merci de me prévenir au moins 48 heures à l''avance en cas d''empêchement. Toute séance annulée moins de 48 heures avant le rendez-vous pourra être décomptée du forfait, sauf cas de force majeure.',
  google_review_url text,
  vat_exempt boolean not null default true,
  vat_mention text not null default 'TVA non applicable, art. 293 B du CGI',
  allow_self_signup boolean not null default false,
  retention_years int not null default 3 check (retention_years between 1 and 10),
  reminders_enabled boolean not null default true,
  admin_notify_email text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.settings (id) values (1);

-- ---------------------------------------------------------------------
-- Historique des modifications (alimenté par triggers)
-- ---------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id text not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  field text,
  old_value jsonb,
  new_value jsonb,
  actor uuid,
  at timestamptz not null default now()
);
create index audit_log_row_idx on public.audit_log (table_name, row_id, at desc);
create index audit_log_at_idx on public.audit_log (at desc);

-- ---------------------------------------------------------------------
-- Journal des notifications (anti-doublons + traçabilité)
-- ---------------------------------------------------------------------
create table public.notification_log (
  id bigint generated always as identity primary key,
  kind text not null,
  channel text not null default 'email' check (channel in ('email', 'sms')),
  recipient text,
  subject text,
  related_id uuid,
  dedupe_key text unique,
  status text not null check (status in ('sent', 'skipped', 'failed')),
  error text,
  created_at timestamptz not null default now()
);
create index notification_log_created_idx on public.notification_log (created_at desc);
