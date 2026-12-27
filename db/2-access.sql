-- Elite PMU, second step after schema.sql.
-- A role belongs to an account, not to an email address: sign-up does not prove who owns the address.
-- Every staff row starts with a one-time code. The person opens login.html?join=<code>, chooses a password, and the row becomes hers.
-- A new manager is added here:  insert into public.staff (name, email, role) values ('...', '...', 'admin') returning code;
alter table public.staff
  add column user_id uuid unique references auth.users (id) on delete set null,
  add column code    uuid unique default gen_random_uuid();

create or replace function public.has_role(r text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.role = r)
$$;
create or replace function public.judge_id() returns integer
language sql stable security definer set search_path = '' as $$
  select s.id from public.staff s where s.user_id = auth.uid() and s.role = 'judge'
$$;

create function public.join_staff(join_code uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare x text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.staff set user_id = auth.uid(), code = null where code = join_code and user_id is null returning role into x;
  if x is null then raise exception 'bad code'; end if;
  return x;
end $$;

-- Who is signed in, for the pages.
create function public.whoami() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('role', public.my_role(),
    'name', (select s.name from public.staff s where s.user_id = auth.uid()),
    'registered', exists (select 1 from public.registrations r where r.user_id = auth.uid()))
$$;

-- The proof of a bank transfer, kept with the profile photo.
alter table public.registrations add column receipt_path text check (receipt_path like user_id::text || '/%');
update storage.buckets set allowed_mime_types = allowed_mime_types || 'application/pdf'::text where id = 'photos';

create or replace function public.register(d jsonb) returns public.registrations
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; c text[];
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select array_agg(distinct x) into c from jsonb_array_elements_text(d -> 'categories') x;
  insert into public.registrations (user_id, email, first_name, last_name, phone, country, level, years, categories,
                                    instagram, display, nickname, photo_path, lang, pay_method, amount, cert_name, address, receipt_path)
  values (auth.uid(), lower(auth.jwt() ->> 'email'), d ->> 'first_name', d ->> 'last_name', d ->> 'phone', d ->> 'country',
          d ->> 'level', d ->> 'years', c, d ->> 'instagram', coalesce(d ->> 'display', 'full'), d ->> 'nickname',
          d ->> 'photo_path', coalesce(d ->> 'lang', 'he'), d ->> 'pay_method', (array[500, 800, 1100])[cardinality(c)],
          d ->> 'cert_name', d ->> 'address', d ->> 'receipt_path')
  returning * into r;
  return r;
end $$;

revoke execute on function public.join_staff(uuid), public.whoami() from public, anon;
grant execute on function public.join_staff(uuid), public.whoami() to authenticated;
