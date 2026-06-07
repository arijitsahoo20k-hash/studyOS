-- ============================================================
-- StudyOS — Supabase Storage Buckets Setup
-- Run in Supabase SQL Editor after creating buckets in dashboard
-- ============================================================

-- 1. First create these buckets in Supabase Dashboard:
--    Storage → New Bucket:
--    - "mistake-attachments" (Public: true)
--    - "note-images"         (Public: true)
--    - "avatars"             (Public: true)

-- 2. Then run these RLS policies:

-- AVATARS bucket
CREATE POLICY "Avatar images are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- MISTAKE-ATTACHMENTS bucket
CREATE POLICY "Mistake images are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'mistake-attachments');

CREATE POLICY "Users can upload mistake images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'mistake-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their mistake images"
ON storage.objects FOR DELETE
USING (bucket_id = 'mistake-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

-- NOTE-IMAGES bucket
CREATE POLICY "Note images are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'note-images');

CREATE POLICY "Users can upload note images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'note-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their note images"
ON storage.objects FOR DELETE
USING (bucket_id = 'note-images' AND auth.uid()::text = (storage.foldername(name))[1]);
