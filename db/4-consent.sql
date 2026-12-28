-- Elite PMU: keeps which terms each contestant agreed to and when (asked by the card clearing companies).
-- Run once after 3-hardening.sql.
begin;
alter table public.registrations add column terms_version text, add column terms_agreed_at timestamptz;

-- The page calls this function; register() itself is no longer open to visitors, so nobody can skip the terms.
create or replace function public.register_with_terms(d jsonb) returns public.registrations
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  if coalesce(d ->> 'terms', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'terms not accepted'; end if;
  r := public.register(d);
  update public.registrations set terms_version = d ->> 'terms', terms_agreed_at = now() where id = r.id returning * into r;
  return r;
end $$;
revoke execute on function public.register_with_terms(jsonb) from public, anon;
grant execute on function public.register_with_terms(jsonb) to authenticated;
revoke execute on function public.register(jsonb) from public, anon, authenticated;
commit;
