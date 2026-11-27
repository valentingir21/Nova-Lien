-- Le rôle service_role (scripts, cron, actions serveur de confiance) doit
-- pouvoir passer les triggers qui appellent les fonctions privées.
grant usage on schema private to service_role;
grant execute on all functions in schema private to service_role;

create or replace function private.is_trusted()
returns boolean language sql stable set search_path = '' as $$
  select coalesce((select auth.role()), '') = 'service_role' or private.is_admin();
$$;
grant execute on function private.is_trusted() to authenticated, service_role;

create or replace function private.guard_feedback()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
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

create or replace function private.guard_testimonial()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_trusted() then
    new.status := 'pending';
    new.published_at := null;
  end if;
  return new;
end;
$$;
