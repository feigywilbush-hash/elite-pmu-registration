-- Elite PMU: a manager who may open everyone's certificate before the results are published.
-- Run once after 4-consent.sql. To give the permission:  update public.staff set certificates = true where email = '...';
begin;
alter table public.staff add column certificates boolean not null default false;

create or replace function public.whoami() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('role', public.my_role(),
    'name', (select s.name from public.staff s where s.user_id = auth.uid()),
    'certificates', exists (select 1 from public.staff s where s.user_id = auth.uid() and s.role = 'admin' and s.certificates),
    'registered', exists (select 1 from public.registrations r where r.user_id = auth.uid()))
$$;
commit;
