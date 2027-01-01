-- Elite PMU: an account may keep fewer files in "photos", now that the photo with the model is no longer uploaded (see 7-joint-photo.sql).
-- Anyone can open an account, so a high limit would let a stranger fill the storage. Run once after 14-delete-contestant.sql.
alter policy "photos quota" on storage.objects with check (bucket_id <> 'photos' or public.room_for_file('photos', 10));
