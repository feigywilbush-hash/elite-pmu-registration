-- Elite PMU: a new judge can choose her first password with "forgot password", without her personal link.
-- Run once after 11-judge-details-later.sql, before the judge-account function is deployed.
-- Her account is opened by the server function only, with a password nobody knows; the emailed link proves that the address is hers.
-- An account that already exists is never linked here: signing up does not prove who owns an address. For it the personal link remains.
create function public.judge_needs_account(m text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.email = lower(trim(m)) and s.role = 'judge' and s.user_id is null)
     and not exists (select 1 from auth.users u where lower(u.email) = lower(trim(m)))
$$;
create function public.link_judge(m text, account uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.staff set user_id = account, code = null where email = lower(trim(m)) and role = 'judge' and user_id is null;
  return found;
end $$;
revoke execute on function public.judge_needs_account(text), public.link_judge(text, uuid) from public, anon, authenticated;
grant execute on function public.judge_needs_account(text), public.link_judge(text, uuid) to service_role;

-- When a manager corrects the email of a judge who has not signed in yet, the account of the old address is let go.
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
    update public.staff s set user_id = null, code = gen_random_uuid()
      where s.id = judge and s.role = 'judge' and s.email is distinct from m
        and exists (select 1 from auth.users u where u.id = s.user_id and u.last_sign_in_at is null);
    update public.staff set name = trim(judge_name), email = m, categories = coalesce(cats, '{}') where id = judge and role = 'judge' returning id into i;
    if i is null then raise exception 'judge not found'; end if;
  end if;
  return i;
end $$;
