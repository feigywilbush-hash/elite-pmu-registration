-- Elite PMU: a manager can delete a contestant for good. Run once after 13-no-joint-photo.sql, before the page that uses it is published.
-- The page first removes her files through the storage service, because SQL may not, and then calls delete_contestant().
begin;
-- Her files may be removed while she is still registered, and never after the results are published.
create function public.may_delete_files(folder text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role('admin') and not exists (select 1 from public.contest where published_at is not null)
    and exists (select 1 from public.registrations where user_id::text = folder)
$$;
revoke execute on function public.may_delete_files(text) from public, anon;
grant execute on function public.may_delete_files(text) to authenticated;
create policy "managers delete a contestant's files" on storage.objects for delete to authenticated
  using (bucket_id in ('photos', 'works') and public.may_delete_files((storage.foldername(name))[1]));

-- Scores go with the works, and the list of card payments goes with the registration. PayPlus keeps its own record of every charge.
create function public.delete_contestant(reg uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  if exists (select 1 from public.contest where published_at is not null) then raise exception 'results are published'; end if;
  select user_id into uid from public.registrations where id = reg for update;
  if uid is null then raise exception 'contestant not found'; end if;
  if exists (select 1 from storage.objects where bucket_id in ('photos', 'works') and name like uid::text || '/%') then raise exception 'files left'; end if;
  delete from public.works where registration_id = reg;
  delete from public.registrations where id = reg;
  -- the sign-in account goes too, unless she is also a manager or a judge
  delete from auth.users u where u.id = uid and not exists (select 1 from public.staff s where s.user_id = uid);
end $$;
revoke execute on function public.delete_contestant(uuid) from public, anon;
grant execute on function public.delete_contestant(uuid) to authenticated;
commit;
