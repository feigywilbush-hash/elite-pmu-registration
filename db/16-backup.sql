-- Elite PMU: the daily backup, and a line for the managers about space and the last backup. Run once after 15-photo-quota.sql.
-- cloudflare/worker.js asks for a backup every six hours, and supabase/functions/backup sends it. The files themselves are not in it.
begin;
create table public.backups (at timestamptz primary key default now(), bytes integer not null);
alter table public.backups enable row level security;
revoke all on public.backups from public, anon, authenticated;

-- Every table of the site, and which account belongs to which email. Passwords are not in it: after a restore each person sets a new one.
create function public.backup_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t text; r jsonb; o jsonb := '{}';
begin
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'public' order by 1 loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x', t) into r;
    o := o || jsonb_build_object(t, r);
  end loop;
  return jsonb_build_object('at', now(), 'tables', o,
    'accounts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email, 'created_at', created_at)), '[]') from auth.users),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('bucket', bucket_id, 'name', name)), '[]') from storage.objects));
end $$;
create function public.backup_done(size integer) returns void
language sql security definer set search_path = '' as $$
  delete from public.backups where at < now() - interval '90 days';
  insert into public.backups (bytes) values (size);
$$;
revoke execute on function public.backup_data(), public.backup_done(integer) from public, anon, authenticated;
grant execute on function public.backup_data(), public.backup_done(integer) to service_role;

create function public.system_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  return jsonb_build_object('files', (select coalesce(sum((metadata->>'size')::bigint), 0) from storage.objects),
    'backup', (select max(at) from public.backups));
end $$;
revoke execute on function public.system_state() from public, anon;
grant execute on function public.system_state() to authenticated;
commit;
