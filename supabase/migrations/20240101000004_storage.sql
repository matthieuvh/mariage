-- =============================================================================
-- La Dolce Vita — Wedding Management App
-- Migration 004: Supabase Storage Buckets & Policies
-- =============================================================================
-- Two private buckets:
--   • documents   — quotes, contracts, bills (PDF + images), max 50 MB
--   • inspirations — mood board images, max 20 MB
--
-- Object path convention (enforced by RLS policies):
--   <wedding_id>/<sub-path>/<filename>
--
-- Access model:
--   • All reads and writes are scoped to members of the wedding that owns the
--     path prefix.  The first segment of the storage path MUST be the wedding UUID.
--   • Signed URLs are generated server-side (short-lived, via
--     storage.createSignedUrl) so clients never hold permanent public tokens.
--   • Unauthenticated access is blocked entirely.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Bucket: documents
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,                              -- private bucket
  52428800,                           -- 50 MB in bytes
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/tiff',
    'image/svg+xml'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET file_size_limit    = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Bucket: inspirations
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'inspirations',
  'inspirations',
  false,                              -- private bucket
  20971520,                           -- 20 MB in bytes
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/tiff',
    'image/svg+xml'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET file_size_limit    = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Helper: extract the wedding_id (first path segment) from a storage object name
-- e.g. '550e8400-e29b-41d4-a716-446655440000/quotes/invoice.pdf'
--   → '550e8400-e29b-41d4-a716-446655440000'
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION storage_object_wedding_id(object_name TEXT)
RETURNS UUID
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT NULLIF(split_part(object_name, '/', 1), '')::UUID;
$$;

-- =============================================================================
-- Storage RLS policies
-- =============================================================================
-- Supabase storage uses the storage.objects table.
-- Policy column `bucket_id` matches our bucket names.
-- `name` is the full object path (e.g. '<wedding_id>/file.pdf').
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Bucket: documents — SELECT (download via signed URL)
-- ---------------------------------------------------------------------------
CREATE POLICY "documents: members can select objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: documents — INSERT (upload)
-- ---------------------------------------------------------------------------
CREATE POLICY "documents: members can insert objects"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: documents — UPDATE (overwrite / metadata)
-- ---------------------------------------------------------------------------
CREATE POLICY "documents: members can update objects"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND is_wedding_member(storage_object_wedding_id(name))
  )
  WITH CHECK (
    bucket_id = 'documents'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: documents — DELETE
-- ---------------------------------------------------------------------------
CREATE POLICY "documents: members can delete objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: inspirations — SELECT
-- ---------------------------------------------------------------------------
CREATE POLICY "inspirations: members can select objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'inspirations'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: inspirations — INSERT
-- ---------------------------------------------------------------------------
CREATE POLICY "inspirations: members can insert objects"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'inspirations'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: inspirations — UPDATE
-- ---------------------------------------------------------------------------
CREATE POLICY "inspirations: members can update objects"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'inspirations'
    AND is_wedding_member(storage_object_wedding_id(name))
  )
  WITH CHECK (
    bucket_id = 'inspirations'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- ---------------------------------------------------------------------------
-- Bucket: inspirations — DELETE
-- ---------------------------------------------------------------------------
CREATE POLICY "inspirations: members can delete objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'inspirations'
    AND is_wedding_member(storage_object_wedding_id(name))
  );

-- =============================================================================
-- Notes on signed URL usage
-- =============================================================================
-- Signed URLs must be generated server-side (Edge Function or backend API) with
-- a short TTL (e.g. 60–300 seconds) using the Supabase Storage JS client:
--
--   const { data, error } = await supabase.storage
--     .from('documents')
--     .createSignedUrl(`${weddingId}/${filename}`, 300);   // 5 min TTL
--
-- The service_role key MUST be used for signing so that the generated token
-- can bypass RLS on download.  Never expose the service_role key to the client.
--
-- Object path convention:
--   documents/   → <wedding_id>/quotes/<uuid>.pdf
--                  <wedding_id>/contracts/<uuid>.pdf
--                  <wedding_id>/misc/<uuid>.jpg
--   inspirations/→ <wedding_id>/<uuid>.jpg
-- =============================================================================
