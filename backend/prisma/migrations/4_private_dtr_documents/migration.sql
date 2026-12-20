INSERT INTO "storage"."buckets" (
    "id",
    "name",
    "public",
    "file_size_limit",
    "allowed_mime_types"
)
VALUES (
    'dtr-documents',
    'dtr-documents',
    false,
    10485760,
    ARRAY[
        'application/pdf',
        'image/jpeg',
        'image/png'
    ]::text[]
)
ON CONFLICT ("id") DO UPDATE
SET
    "public" = false,
    "file_size_limit" = EXCLUDED."file_size_limit",
    "allowed_mime_types" = EXCLUDED."allowed_mime_types";

DROP POLICY IF EXISTS "dtr_documents_select_own"
ON "storage"."objects";

CREATE POLICY "dtr_documents_select_own"
ON "storage"."objects"
FOR SELECT
TO authenticated
USING (
    "bucket_id" = 'dtr-documents'
    AND (storage.foldername("name"))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "dtr_documents_insert_own"
ON "storage"."objects";

CREATE POLICY "dtr_documents_insert_own"
ON "storage"."objects"
FOR INSERT
TO authenticated
WITH CHECK (
    "bucket_id" = 'dtr-documents'
    AND (storage.foldername("name"))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "dtr_documents_update_own"
ON "storage"."objects";

CREATE POLICY "dtr_documents_update_own"
ON "storage"."objects"
FOR UPDATE
TO authenticated
USING (
    "bucket_id" = 'dtr-documents'
    AND (storage.foldername("name"))[1] = auth.uid()::text
)
WITH CHECK (
    "bucket_id" = 'dtr-documents'
    AND (storage.foldername("name"))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "dtr_documents_delete_own"
ON "storage"."objects";

CREATE POLICY "dtr_documents_delete_own"
ON "storage"."objects"
FOR DELETE
TO authenticated
USING (
    "bucket_id" = 'dtr-documents'
    AND (storage.foldername("name"))[1] = auth.uid()::text
);
