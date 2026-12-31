-- Elite PMU: a manager can add a judge before her email or categories are known and complete them later.
-- Run once after 10-judges-see-all.sql.
-- email was the key of staff; the key is now id. A judge without an email can still enter through her personal link.
begin;
alter table public.staff drop constraint staff_pkey;
alter table public.staff add primary key (id);
alter table public.staff alter column email drop not null;
alter table public.staff add constraint staff_email_key unique (email);
alter table public.staff add constraint staff_admin_email check (email is not null or role = 'judge');

create or replace function public.save_judge(judge_name text, judge_email text, cats text[], judge integer default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare i integer; m text := nullif(lower(trim(judge_email)), '');
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  if m !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or coalesce(trim(judge_name), '') = '' then
    raise exception 'missing details'; end if;
  if judge is null then
    insert into public.staff (name, email, role, categories) values (trim(judge_name), m, 'judge', coalesce(cats, '{}')) returning id into i;
  else
    update public.staff set name = trim(judge_name), email = m, categories = coalesce(cats, '{}') where id = judge and role = 'judge' returning id into i;
    if i is null then raise exception 'judge not found'; end if;
  end if;
  return i;
end $$;
commit;
