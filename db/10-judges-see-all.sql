-- Elite PMU: judges see every approved work, by number only. Each judge still scores only the categories the managers gave her: put_score() checks it and does not change.
-- Run once after 9-card.sql. The pages work before and after it.
begin;
create or replace function public.judge_works() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', s.name, 'id', s.id, 'categories', to_jsonb(s.categories), 'locked', (select c.locked from public.contest c),
    'works', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'ser', right(r.ser, 4), 'category', w.category, 'level', public.level_in(r, w.category),
        'photos', w.photos, 'video', w.video, 'technique', w.technique, 'pigment', w.pigment, 'locked', public.group_locked(w.category, public.level_in(r, w.category)),
        'score', (select jsonb_build_object('v', x.v, 'cm', x.comment, 'done', x.done) from public.scores x
                  where x.work_id = w.id and x.judge_id = s.id)) order by r.ser)
      from public.works w join public.registrations r on r.id = w.registration_id
      where w.status = 'approved'), '[]'::jsonb))
  from public.staff s where s.id = public.judge_id()
$$;

create or replace function public.judge_may_open(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.judge_id() is not null and exists (select 1 from public.works w
    where w.status = 'approved' and regexp_replace(path, '[.]s[.]jpg$', '') = any (w.photos || w.video))
$$;
commit;
