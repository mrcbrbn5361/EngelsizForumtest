-- PREVIEW REVIEW ONLY: do not apply to a shared live project before approval and client rollout.
-- Keep existing voice audio objects intact; only change the access boundary.
BEGIN;
UPDATE storage.buckets SET public = false WHERE id = 'voice-messages';
DROP POLICY IF EXISTS "Public Access voice-messages" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload voice-messages" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own voice-messages" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own voice-messages" ON storage.objects;
-- Existing conversation-members read/upload policies remain; server code also validates
-- current conversation membership before issuing a signed URL. Verify on an isolated
-- test project that non-members cannot read, sign, or upload an object for another conversation.
COMMIT;
