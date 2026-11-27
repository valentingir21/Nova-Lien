-- =====================================================================
-- RLS : activée sur TOUTES les tables, sans exception.
-- Principe : l'admin a tout, le client ne voit que ses duos, et n'écrit
-- que dans les tables qui lui sont ouvertes.
-- Aucune policy n'est accordée au rôle anon.
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'clients', 'profiles', 'client_preferences', 'dogs', 'duo_problems', 'duo_objectives',
    'private_notes', 'packages', 'places', 'appointments', 'resources', 'resource_assignments',
    'session_reports', 'report_private_notes', 'homework', 'homework_checks', 'client_feedback',
    'media', 'templates', 'milestones', 'testimonials', 'settings', 'audit_log', 'notification_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    -- L'administratrice a un accès complet à chaque table.
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t || '_admin_all', t
    );
  end loop;
end;
$$;

-- Tables STRICTEMENT réservées à l'admin (aucune policy client) :
--   private_notes, report_private_notes, places, templates, audit_log, notification_log

-- profiles : chacun lit son propre profil ---------------------------------
create policy profiles_self_read on public.profiles
  for select to authenticated using (id = (select auth.uid()));

-- clients : le client lit sa fiche, sans pouvoir la modifier ---------------
create policy clients_self_read on public.clients
  for select to authenticated using (id = (select private.my_client_id()));

-- client_preferences : lecture + écriture par le client lui-même -----------
create policy prefs_self_read on public.client_preferences
  for select to authenticated using (client_id = (select private.my_client_id()));
create policy prefs_self_insert on public.client_preferences
  for insert to authenticated with check (client_id = (select private.my_client_id()));
create policy prefs_self_update on public.client_preferences
  for update to authenticated
  using (client_id = (select private.my_client_id()))
  with check (client_id = (select private.my_client_id()));

-- dogs : lecture seule pour le client -------------------------------------
create policy dogs_owner_read on public.dogs
  for select to authenticated using (client_id = (select private.my_client_id()));

-- duo_problems : lecture seule -------------------------------------------
create policy problems_owner_read on public.duo_problems
  for select to authenticated using (private.owns_dog(dog_id));

-- duo_objectives : lecture + écriture (co-rédigés) -------------------------
create policy objectives_owner_read on public.duo_objectives
  for select to authenticated using (private.owns_dog(dog_id));
create policy objectives_owner_insert on public.duo_objectives
  for insert to authenticated with check (private.owns_dog(dog_id));
create policy objectives_owner_update on public.duo_objectives
  for update to authenticated using (private.owns_dog(dog_id)) with check (private.owns_dog(dog_id));

-- packages : lecture seule -------------------------------------------------
create policy packages_owner_read on public.packages
  for select to authenticated using (private.owns_dog(dog_id));

-- appointments : lecture seule (confirmation via la RPC confirm_appointment)
create policy appointments_owner_read on public.appointments
  for select to authenticated using (private.owns_dog(dog_id));

-- session_reports : uniquement PUBLIÉS (les brouillons sont invisibles en base)
create policy reports_owner_read_published on public.session_reports
  for select to authenticated using (status = 'published' and private.owns_dog(dog_id));

-- homework : visibles si le compte rendu est publié -----------------------
create policy homework_owner_read on public.homework
  for select to authenticated using (private.report_visible(report_id));

-- homework_checks : le client coche / décoche, jamais dans le futur --------
create policy checks_owner_read on public.homework_checks
  for select to authenticated using (private.owns_dog(dog_id));
create policy checks_owner_insert on public.homework_checks
  for insert to authenticated with check (
    private.owns_dog(dog_id)
    and day <= private.paris_today() + 1
    and exists (
      select 1 from public.homework h
       where h.id = homework_id and h.dog_id = homework_checks.dog_id and private.report_visible(h.report_id)
    )
  );
create policy checks_owner_delete on public.homework_checks
  for delete to authenticated using (private.owns_dog(dog_id));

-- client_feedback : sur un compte rendu publié de son duo -----------------
create policy feedback_owner_read on public.client_feedback
  for select to authenticated using (private.owns_dog(dog_id));
create policy feedback_owner_insert on public.client_feedback
  for insert to authenticated with check (
    private.owns_dog(dog_id)
    and exists (select 1 from public.session_reports s where s.id = report_id and s.dog_id = client_feedback.dog_id and s.status = 'published')
  );
create policy feedback_owner_update on public.client_feedback
  for update to authenticated using (private.owns_dog(dog_id)) with check (private.owns_dog(dog_id));

-- resources : publiées, et visibles par tous OU attribuées / liées à un devoir
create policy resources_client_read on public.resources
  for select to authenticated using (
    published and (
      visibility = 'all'
      or exists (select 1 from public.resource_assignments ra where ra.resource_id = resources.id and private.owns_dog(ra.dog_id))
      or exists (select 1 from public.homework h where h.resource_id = resources.id and private.report_visible(h.report_id))
      or exists (select 1 from public.session_reports s where s.troubleshooting_resource_id = resources.id and s.status = 'published' and private.owns_dog(s.dog_id))
    )
  );
create policy assignments_owner_read on public.resource_assignments
  for select to authenticated using (private.owns_dog(dog_id));

-- media : visibles si rattachés à son duo (et au compte rendu publié s'il y en a un)
create policy media_owner_read on public.media
  for select to authenticated using (
    private.owns_dog(dog_id)
    and visible_to_client
    and (report_id is null or private.report_visible(report_id))
  );
-- Le client ajoute des photos / vidéos uniquement à SON retour de séance.
create policy media_owner_insert on public.media
  for insert to authenticated with check (
    private.owns_dog(dog_id)
    and feedback_id is not null
    and report_id is null
    and visible_to_client
    and uploaded_by = (select auth.uid())
    and exists (select 1 from public.client_feedback f where f.id = feedback_id and f.dog_id = media.dog_id)
  );
create policy media_owner_delete on public.media
  for delete to authenticated using (
    private.owns_dog(dog_id) and feedback_id is not null and uploaded_by = (select auth.uid())
  );

-- milestones : lecture seule ---------------------------------------------
create policy milestones_owner_read on public.milestones
  for select to authenticated using (private.owns_dog(dog_id));

-- testimonials : le client dépose et relit les siens ----------------------
create policy testimonials_owner_read on public.testimonials
  for select to authenticated using (client_id = (select private.my_client_id()));
create policy testimonials_owner_insert on public.testimonials
  for insert to authenticated with check (
    client_id = (select private.my_client_id())
    and (dog_id is null or private.owns_dog(dog_id))
  );

-- settings : lisibles par tout utilisateur connecté ------------------------
create policy settings_read on public.settings
  for select to authenticated using (true);

-- Aucun droit pour anon sur les tables de l'espace privé.
revoke all on all tables in schema public from anon;
