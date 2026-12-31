-- Elite PMU: the photo of the contestant together with her model is no longer asked for in any category.
-- Run once after 12-judge-first-password.sql, before the page without this photo goes live. Photos already sent stay, and earlier pages keep working.
create or replace function public.submit_work(cat text, photo_paths text[], video_path text, tech text, pig text, joint_path text default null) returns void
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
  if joint_path is not null and (joint_path not like auth.uid()::text || '/%'
        or not exists (select 1 from storage.objects o where o.bucket_id = 'photos' and o.name = joint_path)) then
    raise exception 'bad joint photo'; end if;
  insert into public.works as w (registration_id, category, photos, video, technique, pigment, joint)
  values (r.id, cat, photo_paths, video_path, tech, pig, joint_path)
  on conflict (registration_id, category) do update
    set photos = excluded.photos, video = excluded.video, technique = excluded.technique, pigment = excluded.pigment,
        joint = coalesce(excluded.joint, w.joint), status = 'review', fix_note = null, submitted_at = now()
    where w.status = 'fix';
  if not found then raise exception 'work is locked'; end if;
end $$;
