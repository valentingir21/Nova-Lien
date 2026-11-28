-- La sauvegarde automatique crée la ligne avec la seule clé problem_id : on complète dog_id.
create or replace function private.fill_problem_private_dog()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.dog_id is null then
    select p.dog_id into new.dog_id from public.duo_problems p where p.id = new.problem_id;
  end if;
  return new;
end;
$$;
create trigger duo_problem_private_dog before insert on public.duo_problem_private
  for each row execute function private.fill_problem_private_dog();
