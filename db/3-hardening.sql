-- Elite PMU, third step after 2-access.sql: dates, limits and judging rules found missing in the review before launch.

-- Registrations and new works close here. A work that a manager reopened may still be corrected, until the results are published.
create function public.closes_at() returns timestamptz language sql immutable set search_path = '' as $$ select timestamptz '2027-03-01 00:00+02' $$;

-- Numbers follow each other: a failed registration no longer uses one up.
alter table public.registrations alter column ser drop default;
create function public.next_ser() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(27);
  select 'EP-27-' || lpad(n::text, greatest(4, length(n::text)), '0') into new.ser
  from (select coalesce(max(substr(ser, 7)::int), 0) + 1 as n from public.registrations) t;
  return new;
end $$;
revoke execute on function public.next_ser() from public, anon, authenticated;
create trigger next_ser before insert on public.registrations for each row execute function public.next_ser();

-- How many files one account may store.
create function public.room_for_file(b text, max_files int) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < max_files from storage.objects
  where bucket_id = b and (storage.foldername(name))[1] = auth.uid()::text $$;
revoke execute on function public.room_for_file(text, int) from public, anon;
grant execute on function public.room_for_file(text, int) to authenticated;
create policy "photos quota" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'photos' or public.room_for_file('photos', 8));
create policy "works quota" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'works' or public.room_for_file('works', 200));

create or replace function public.register(d jsonb) returns public.registrations
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; c text[]; price integer[];
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if now() > public.closes_at() or (select published_at is not null from public.contest) then raise exception 'closed'; end if;
  if exists (select 1 from public.staff where user_id = auth.uid()) then raise exception 'staff cannot register'; end if;
  price := case when now() < '2027-01-31 00:00+02' then array[500, 800, 1100] else array[800, 1200, 1600] end;  -- early price until 30.01.27
  select array_agg(distinct x) into c from jsonb_array_elements_text(d -> 'categories') x;
  insert into public.registrations (user_id, email, first_name, last_name, phone, country, level, years, categories,
                                    instagram, display, nickname, photo_path, lang, pay_method, amount, cert_name, address, receipt_path)
  values (auth.uid(), lower(auth.jwt() ->> 'email'), d ->> 'first_name', d ->> 'last_name', d ->> 'phone', d ->> 'country',
          d ->> 'level', d ->> 'years', c, d ->> 'instagram', coalesce(d ->> 'display', 'full'), d ->> 'nickname',
          d ->> 'photo_path', coalesce(d ->> 'lang', 'he'), d ->> 'pay_method', price[cardinality(c)],
          d ->> 'cert_name', d ->> 'address', d ->> 'receipt_path')
  returning * into r;
  return r;
end $$;

create or replace function public.submit_work(cat text, photo_paths text[], video_path text, tech text, pig text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  select * into r from public.registrations where user_id = auth.uid();
  if r.id is null then raise exception 'not registered'; end if;
  if r.pay_status <> 'paid' then raise exception 'payment not approved'; end if;
  if not cat = any (r.categories) then raise exception 'not registered to this category'; end if;
  if exists (select 1 from unnest(photo_paths || video_path) p where p is null or p not like auth.uid()::text || '/%') then
    raise exception 'bad photo path'; end if;
  if (select published_at is not null from public.contest) or (now() > public.closes_at()
      and not exists (select 1 from public.works where registration_id = r.id and category = cat and status = 'fix')) then
    raise exception 'closed'; end if;
  if (select count(distinct o.name) from storage.objects o where o.bucket_id = 'works' and o.name = any
      (photo_paths || video_path || array(select p || '.s.jpg' from unnest(photo_paths) p))) <> 19 then
    raise exception 'missing files'; end if;
  insert into public.works as w (registration_id, category, photos, video, technique, pigment)
  values (r.id, cat, photo_paths, video_path, tech, pig)
  on conflict (registration_id, category) do update
    set photos = excluded.photos, video = excluded.video, technique = excluded.technique, pigment = excluded.pigment,
        status = 'review', fix_note = null, submitted_at = now()
    where w.status = 'fix';
  if not found then raise exception 'work is locked'; end if;
end $$;

create or replace function public.join_staff(join_code uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare x text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.registrations where user_id = auth.uid()) then raise exception 'contestant cannot join'; end if;
  update public.staff set user_id = auth.uid(), code = null where code = join_code and user_id is null returning role into x;
  if x is null then raise exception 'bad code'; end if;
  return x;
end $$;

-- The contestant can read her own row, so it keeps the manager's account id and not the email.
create or replace function public.set_payment(reg uuid, paid boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.registrations set pay_status = case when paid then 'paid' else 'pending' end,
    approved_by = case when paid then auth.uid()::text end, approved_at = case when paid then now() end
  where id = reg;
  if not found then raise exception 'registration not found'; end if;
end $$;

-- Publishing closes the scores of the published categories only; the others go on being judged.
create function public.group_locked(cat text, lvl text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(c.results ? (cat || '|' || lvl), false) from public.contest c
$$;
create or replace function public.judge_works() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', s.name, 'id', s.id, 'categories', to_jsonb(s.categories), 'locked', (select c.locked from public.contest c),
    'works', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'ser', right(r.ser, 4), 'category', w.category, 'level', r.level,
        'photos', w.photos, 'video', w.video, 'technique', w.technique, 'pigment', w.pigment, 'locked', public.group_locked(w.category, r.level),
        'score', (select jsonb_build_object('v', x.v, 'cm', x.comment, 'done', x.done) from public.scores x
                  where x.work_id = w.id and x.judge_id = s.id)) order by r.ser)
      from public.works w join public.registrations r on r.id = w.registration_id
      where w.status = 'approved' and w.category = any (s.categories)), '[]'::jsonb))
  from public.staff s where s.id = public.judge_id()
$$;

create or replace function public.put_score(work uuid, vals integer[], note text, is_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare j integer := public.judge_id();
begin
  if j is null then raise exception 'judges only'; end if;
  if (select c.locked from public.contest c) then raise exception 'scores are locked'; end if;
  if not exists (select 1 from public.works w join public.staff s on s.id = j
                 where w.id = work and w.status = 'approved' and w.category = any (s.categories)) then
    raise exception 'not your work'; end if;
  if (select public.group_locked(w.category, r.level) from public.works w join public.registrations r on r.id = w.registration_id where w.id = work) then
    raise exception 'scores are locked'; end if;
  insert into public.scores as x (work_id, judge_id, v, comment, done) values (work, j, vals, note, is_done)
  on conflict (work_id, judge_id) do update set v = excluded.v, comment = excluded.comment, done = excluded.done, saved_at = now();
end $$;

create or replace function public.publish_results() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare res jsonb;
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  with w as (
    select k.id, k.category, r.level, r.ser, r.country, k.photos[4] as photo,
           case r.display when 'full' then trim(r.first_name || ' ' || r.last_name) when 'nick' then nullif(trim(r.nickname), '') end as shown,
           (select count(*) from public.staff s where s.role = 'judge' and k.category = any (s.categories)) as need,
           (select count(*) from public.scores x join public.staff s on s.id = x.judge_id
             where x.work_id = k.id and x.done and k.category = any (s.categories)) as got,
           (select avg((select sum(n) from unnest(x.v) n)) from public.scores x join public.staff s on s.id = x.judge_id
             where x.work_id = k.id and x.done and k.category = any (s.categories)) as average
    from public.works k join public.registrations r on r.id = k.registration_id where k.status = 'approved'),
  ranked as (select w.*, rank() over (partition by category, level order by average desc) as place,
                    bool_and(need > 0 and got = need) over (partition by category, level) as ready from w),
  groups as (select category || '|' || level as g, jsonb_agg(jsonb_build_object('id', '#' || right(ser, 4), 'name', shown,
                    'country', case when shown is not null then country end, 'average', round(average, 2), 'place', place,
                    'photo', case when place <= 3 then photo end) order by average desc, ser) as list
             from ranked where ready group by 1)
  select jsonb_object_agg(g, list) into res from groups;
  if res is null then raise exception 'nothing is ready'; end if;
  update public.contest set results = res, published_at = now() where id;
  return res;
end $$;

-- The scores stay locked after a cancelled publication; opening them again is a separate step.
create or replace function public.unpublish_results() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.contest set results = null, published_at = null, locked = true where id;
end $$;

-- A work returned for correction has to be scored again.
create or replace function public.review_work(work uuid, new_status text, note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  if (select public.group_locked(w.category, r.level) from public.works w join public.registrations r on r.id = w.registration_id where w.id = work) then
    raise exception 'results are published'; end if;
  update public.works set status = new_status, fix_note = note where id = work;
  if not found then raise exception 'work not found'; end if;
  if new_status <> 'approved' then update public.scores set done = false where work_id = work; end if;
end $$;

alter table public.scores add constraint no_empty_scores check (array_position(v, null) is null);

revoke execute on function public.closes_at(), public.group_locked(text, text) from public, anon, authenticated;
