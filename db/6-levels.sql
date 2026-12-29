-- Elite PMU: a level for each category (a contestant may be a master in one and a junior in another).
-- Run once after 5-certificates.sql, before the pages that send "levels" go live. The older pages keep working after it.
begin;
-- levels: {"lips": "junior", "liner": "master"}. level stays as the highest of them, and the years of experience are checked against it.
alter table public.registrations add column levels jsonb not null default '{}';
update public.registrations r set levels = (select jsonb_object_agg(c, r.level) from unnest(r.categories) c);

create function public.level_in(r public.registrations, cat text) returns text
language sql immutable set search_path = '' as $$ select coalesce(r.levels ->> cat, r.level) $$;
revoke execute on function public.level_in(public.registrations, text) from public, anon, authenticated;

create or replace function public.register_with_terms(d jsonb) returns public.registrations
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; l jsonb;
begin
  if coalesce(d ->> 'terms', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'terms not accepted'; end if;
  select jsonb_object_agg(c, coalesce(d -> 'levels' ->> c, d ->> 'level')) into l from jsonb_array_elements_text(d -> 'categories') c;
  if exists (select 1 from jsonb_each_text(l) x where x.value is null or x.value not in ('junior', 'master')) then
    raise exception 'bad level' using errcode = '23514'; end if;
  r := public.register(d || jsonb_build_object('level',
         case when exists (select 1 from jsonb_each_text(l) x where x.value = 'master') then 'master' else 'junior' end));
  update public.registrations set terms_version = d ->> 'terms', terms_agreed_at = now(), levels = l where id = r.id returning * into r;
  return r;
end $$;

-- Judging, locking and results go by the level of the work's own category. Only that expression changes in these functions.
do $$
declare f record; src text;
begin
  for f in select * from (values ('judge_works()', 'r.level', 'public.level_in(r, w.category)'),
                                 ('put_score(uuid, integer[], text, boolean)', 'r.level', 'public.level_in(r, w.category)'),
                                 ('review_work(uuid, text, text)', 'r.level', 'public.level_in(r, w.category)'),
                                 ('publish_results()', 'r.level,', 'public.level_in(r, k.category) as level,')) t(fn, was, now_is) loop
    src := pg_get_functiondef(('public.' || f.fn)::regprocedure);
    if position(f.was in src) = 0 then raise exception 'r.level not found in %', f.fn; end if;
    execute replace(src, f.was, f.now_is);
  end loop;
end $$;
commit;
