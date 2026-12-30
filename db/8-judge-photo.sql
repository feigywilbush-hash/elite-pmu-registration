-- Elite PMU: a photo of each judge, uploaded by the managers and shown to the judge on her own page.
-- Run once after 7-joint-photo.sql. It only adds; the earlier pages keep working after it.
begin;
-- a small square JPEG kept in the row itself. staff is read by managers only (see schema.sql)
alter table public.staff add column photo text check (length(photo) <= 200000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$');

-- an empty new_photo removes the photo
create function public.set_judge_photo(judge integer, new_photo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'managers only'; end if;
  update public.staff set photo = nullif(new_photo, '') where id = judge and role = 'judge';
  if not found then raise exception 'judge not found'; end if;
end $$;

-- the signed-in judge's own photo
create function public.my_judge_photo() returns text
language sql stable security definer set search_path = '' as $$
  select s.photo from public.staff s where s.id = public.judge_id()
$$;
revoke execute on function public.set_judge_photo(integer, text), public.my_judge_photo() from public, anon;
grant execute on function public.set_judge_photo(integer, text), public.my_judge_photo() to authenticated;
commit;
