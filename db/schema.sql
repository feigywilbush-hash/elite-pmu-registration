-- Elite PMU: registrations, payments and submitted works (Supabase / PostgreSQL).
-- Contestants sign in with email and password; a forgotten password is reset by an emailed link. Permissions are enforced here, not in the pages.

-- Managers and judges, by email. Managers are added only from the Supabase dashboard; managers add judges on their page.
-- Run 2-access.sql after this file: it ties a role to a signed-in account through a personal link, not to the email address.
create table public.staff (
  id    integer generated always as identity unique,
  name  text not null default '' check (length(name) <= 120),
  email text primary key check (email = lower(email)),
  role  text not null check (role in ('admin', 'judge')),
  categories text[] not null default '{}'  -- what a judge scores, chosen by the managers
                check (categories <@ array['lips', 'liner', 'powder', 'micro', 'hyper'])
);

create function public.has_role(r text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s
                 where s.email = lower(auth.jwt() ->> 'email') and s.role = r)
$$;

create sequence public.contestant_no;

create table public.registrations (
  id          uuid primary key default gen_random_uuid(),
  ser         text not null unique default 'EP-27-' || lpad(nextval('public.contestant_no')::text, 4, '0'),
  user_id     uuid not null unique references auth.users (id),
  email       text not null,
  first_name  text not null check (length(trim(first_name)) between 1 and 80),
  last_name   text not null check (length(trim(last_name)) between 1 and 80),
  phone       text not null check (length(trim(phone)) between 3 and 40),
  country     text not null check (country in ('il', 'us', 'ru', 'ua', 'other')),
  level       text not null check (level in ('junior', 'master')),
  years       text not null check (years in ('lt1', '1-3', '3-5', 'gt5')),
  categories  text[] not null check (cardinality(categories) between 1 and 3
                and categories <@ array['lips', 'liner', 'powder', 'micro', 'hyper']),
  instagram   text check (length(instagram) <= 200),
  display     text not null default 'full' check (display in ('full', 'nick', 'anon')),
  nickname    text check (length(nickname) <= 80),
  cert_name   text not null check (length(trim(cert_name)) between 1 and 120),  -- in English letters
  address     text not null check (length(trim(address)) between 3 and 300),
  photo_path  text check (photo_path like user_id::text || '/%'),
  lang        text not null default 'he' check (lang in ('he', 'en', 'ru')),
  pay_method  text not null check (pay_method in ('card', 'bit', 'bank')),
  pay_status  text not null default 'pending' check (pay_status in ('pending', 'paid')),
  amount      integer not null,
  approved_by text,
  approved_at timestamptz,
  created_at  timestamptz not null default now(),
  check ((level = 'junior') = (years in ('lt1', '1-3')))
);

create table public.works (
  id              uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations (id),
  category        text not null check (category in ('lips', 'liner', 'powder', 'micro', 'hyper')),
  status          text not null default 'review' check (status in ('review', 'fix', 'approved')),
  photos          text[] not null check (cardinality(photos) = 9),  -- in the order of SHOTS in option-3/assets/app.js
  video           text not null,
  technique       text check (length(technique) <= 300),
  pigment         text check (length(pigment) <= 300),
  fix_note        text,
  submitted_at    timestamptz not null default now(),
  unique (registration_id, category)
);

alter table public.staff         enable row level security;
alter table public.registrations enable row level security;
alter table public.works         enable row level security;

revoke all on public.staff, public.registrations, public.works from anon, authenticated;
revoke all on sequence public.contestant_no from anon, authenticated;
grant select on public.registrations, public.works to authenticated;
-- A contestant may correct contact details, never the number, the sum or the payment status.
grant update (first_name, last_name, phone, country, instagram, display, nickname, cert_name, address, photo_path)
  on public.registrations to authenticated;

create policy "own or admin reads" on public.registrations for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('admin')));
create policy "own details" on public.registrations for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own or admin reads" on public.works for select to authenticated
  using ((select public.has_role('admin')) or registration_id in
         (select r.id from public.registrations r where r.user_id = (select auth.uid())));

-- Which role the signed-in person has: admin, judge or contestant.
create function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select case when public.has_role('admin') then 'admin' when public.has_role('judge') then 'judge' else 'contestant' end
$$;

-- The sum, the number and the payment status are set here, so the browser cannot choose them.
create function public.register(d jsonb) returns public.registrations
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; c text[];
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select array_agg(distinct x) into c from jsonb_array_elements_text(d -> 'categories') x;
  insert into public.registrations (user_id, email, first_name, last_name, phone, country, level, years, categories,
                                    instagram, display, nickname, photo_path, lang, pay_method, amount, cert_name, address)
  values (auth.uid(), lower(auth.jwt() ->> 'email'), d ->> 'first_name', d ->> 'last_name', d ->> 'phone', d ->> 'country',
          d ->> 'level', d ->> 'years', c, d ->> 'instagram', coalesce(d ->> 'display', 'full'), d ->> 'nickname',
          d ->> 'photo_path', coalesce(d ->> 'lang', 'he'), d ->> 'pay_method', (array[500, 800, 1100])[cardinality(c)],
          d ->> 'cert_name', d ->> 'address')
  returning * into r;
  return r;
end $$;

create function public.set_payment(reg uuid, paid boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.registrations set pay_status = case when paid then 'paid' else 'pending' end,
    approved_by = case when paid then auth.jwt() ->> 'email' end, approved_at = case when paid then now() end
  where id = reg;
  if not found then raise exception 'registration not found'; end if;
end $$;

-- Opens only after the payment was approved. A sent work is locked until a manager reopens it.
create function public.submit_work(cat text, photo_paths text[], video_path text, tech text, pig text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  select * into r from public.registrations where user_id = auth.uid();
  if r.id is null then raise exception 'not registered'; end if;
  if r.pay_status <> 'paid' then raise exception 'payment not approved'; end if;
  if not cat = any (r.categories) then raise exception 'not registered to this category'; end if;
  if exists (select 1 from unnest(photo_paths || video_path) p where p is null or p not like auth.uid()::text || '/%') then
    raise exception 'bad photo path'; end if;
  insert into public.works as w (registration_id, category, photos, video, technique, pigment)
  values (r.id, cat, photo_paths, video_path, tech, pig)
  on conflict (registration_id, category) do update
    set photos = excluded.photos, video = excluded.video, technique = excluded.technique, pigment = excluded.pigment,
        status = 'review', fix_note = null, submitted_at = now()
    where w.status = 'fix';
  if not found then raise exception 'work is locked'; end if;
end $$;

create function public.review_work(work uuid, new_status text, note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.works set status = new_status, fix_note = note where id = work;
  if not found then raise exception 'work not found'; end if;
end $$;

-- Judging. Scores are ten numbers from 0 (not scored yet) to 10.
create table public.scores (
  work_id  uuid not null references public.works (id) on delete cascade,
  judge_id integer not null references public.staff (id) on delete cascade,
  v        integer[] not null check (cardinality(v) = 10 and 0 <= all (v) and 10 >= all (v)),
  comment  text check (length(comment) <= 2000),
  done     boolean not null default false check (not done or 1 <= all (v)),
  saved_at timestamptz not null default now(),
  primary key (work_id, judge_id)
);
-- One row: whether scores are locked, and the published results.
create table public.contest (
  id           boolean primary key default true check (id),
  locked       boolean not null default false,
  published_at timestamptz,
  results      jsonb
);
insert into public.contest default values;
alter table public.scores  enable row level security;
alter table public.contest enable row level security;
revoke all on public.scores, public.contest from anon, authenticated;
grant select on public.scores, public.staff to authenticated;
create policy "managers read" on public.scores for select to authenticated using ((select public.has_role('admin')));
create policy "managers read" on public.staff  for select to authenticated using ((select public.has_role('admin')));

create function public.save_judge(judge_name text, judge_email text, cats text[], judge integer default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare i integer; m text := lower(trim(judge_email));
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  if m !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or trim(judge_name) = '' or coalesce(cardinality(cats), 0) = 0 then
    raise exception 'missing details'; end if;
  if judge is null then
    insert into public.staff (name, email, role, categories) values (trim(judge_name), m, 'judge', cats) returning id into i;
  else
    update public.staff set name = trim(judge_name), email = m, categories = cats where id = judge and role = 'judge' returning id into i;
    if i is null then raise exception 'judge not found'; end if;
  end if;
  return i;
end $$;

create function public.remove_judge(judge integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  delete from public.staff where id = judge and role = 'judge';
end $$;

create function public.judge_id() returns integer
language sql stable security definer set search_path = '' as $$
  select s.id from public.staff s where s.email = lower(auth.jwt() ->> 'email') and s.role = 'judge'
$$;

-- What a judge sees: the number, never the name or the contact details.
create function public.judge_works() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', s.name, 'id', s.id, 'categories', to_jsonb(s.categories), 'locked', (select c.locked from public.contest c),
    'works', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'ser', right(r.ser, 4), 'category', w.category, 'level', r.level,
        'photos', w.photos, 'video', w.video, 'technique', w.technique, 'pigment', w.pigment,
        'score', (select jsonb_build_object('v', x.v, 'cm', x.comment, 'done', x.done) from public.scores x
                  where x.work_id = w.id and x.judge_id = s.id)) order by r.ser)
      from public.works w join public.registrations r on r.id = w.registration_id
      where w.status = 'approved' and w.category = any (s.categories)), '[]'::jsonb))
  from public.staff s where s.id = public.judge_id()
$$;

create function public.judge_may_open(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.works w join public.staff s on s.id = public.judge_id() and w.category = any (s.categories)
    where w.status = 'approved' and regexp_replace(path, '[.]s[.]jpg$', '') = any (w.photos || w.video))
$$;

create function public.put_score(work uuid, vals integer[], note text, is_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare j integer := public.judge_id();
begin
  if j is null then raise exception 'judges only'; end if;
  if (select c.locked from public.contest c) then raise exception 'scores are locked'; end if;
  if not exists (select 1 from public.works w join public.staff s on s.id = j
                 where w.id = work and w.status = 'approved' and w.category = any (s.categories)) then
    raise exception 'not your work'; end if;
  insert into public.scores as x (work_id, judge_id, v, comment, done) values (work, j, vals, note, is_done)
  on conflict (work_id, judge_id) do update set v = excluded.v, comment = excluded.comment, done = excluded.done, saved_at = now();
end $$;

create function public.set_lock(on_off boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.contest set locked = on_off where id;
end $$;

-- Publishes every category and level in which all its judges have scored all its works. Names follow each contestant's choice.
create function public.publish_results() returns jsonb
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
  update public.contest set results = res, published_at = now(), locked = true where id;
  return res;
end $$;

create function public.unpublish_results() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.contest set results = null, published_at = null, locked = false where id;
end $$;

-- Open to visitors. "locked" is for the managers' page.
create function public.public_results() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('at', c.published_at, 'groups', c.results, 'locked', c.locked) from public.contest c
$$;
create function public.is_published_photo(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.contest c, jsonb_each(c.results) g, jsonb_array_elements(g.value) e
                 where e ->> 'photo' = regexp_replace(path, '[.]s[.]jpg$', ''))
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.has_role(text), public.my_role(), public.register(jsonb), public.set_payment(uuid, boolean),
  public.submit_work(text, text[], text, text, text), public.review_work(uuid, text, text),
  public.save_judge(text, text, text[], integer), public.remove_judge(integer), public.judge_id(), public.judge_works(),
  public.judge_may_open(text), public.put_score(uuid, integer[], text, boolean), public.set_lock(boolean),
  public.publish_results(), public.unpublish_results() to authenticated;
grant execute on function public.public_results(), public.is_published_photo(text) to anon, authenticated;

-- Private file storage: each contestant writes to a folder named by their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', false, 5242880,  array['image/jpeg', 'image/png', 'image/webp']),
  ('works',  'works',  false, 52428800,  array['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime', 'video/webm']);
create policy "own folder or admin reads" on storage.objects for select to authenticated
  using (bucket_id in ('photos', 'works')
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role('admin'))));
create policy "own profile photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- A judge opens only files of approved works in her categories.
create policy "judge reads approved works" on storage.objects for select to authenticated
  using (bucket_id = 'works' and (select public.has_role('judge')) and public.judge_may_open(name));
-- Visitors see only the photos of the published winners.
create policy "published winners" on storage.objects for select to anon, authenticated
  using (bucket_id = 'works' and public.is_published_photo(name));
create policy "works after payment" on storage.objects for insert to authenticated
  with check (bucket_id = 'works' and (storage.foldername(name))[1] = (select auth.uid())::text
              and exists (select 1 from public.registrations r where r.user_id = (select auth.uid()) and r.pay_status = 'paid'));
