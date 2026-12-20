-- AlterTable
ALTER TABLE "attendance" ADD COLUMN IF NOT EXISTS "user_id" UUID;

-- AlterTable
ALTER TABLE "break_records" ADD COLUMN IF NOT EXISTS "user_id" UUID;

-- AlterTable
ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "user_id" UUID;

-- AlterTable
ALTER TABLE "dtr_reports" ADD COLUMN IF NOT EXISTS "user_id" UUID;

-- AlterTable
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "user_id" UUID;

-- AlterTable
ALTER TABLE "system_settings" ADD COLUMN IF NOT EXISTS "user_id" UUID,
ALTER COLUMN "id" DROP DEFAULT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "app_users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "app_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "app_config" (
    "id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000002',
    "max_users" INTEGER NOT NULL DEFAULT 1,
    "setup_complete" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "app_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "documents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "report_id" UUID,
    "storage_path" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "app_users_email_key" ON "app_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "documents_storage_path_key" ON "documents"("storage_path");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "documents_user_id_idx" ON "documents"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "documents_report_id_idx" ON "documents"("report_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "attendance_user_id_idx" ON "attendance"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "attendance_user_id_work_date_key" ON "attendance"("user_id", "work_date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "break_records_user_id_idx" ON "break_records"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "companies_user_id_idx" ON "companies"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "companies_user_id_key" ON "companies"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "dtr_reports_user_id_idx" ON "dtr_reports"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "dtr_reports_user_id_month_year_key" ON "dtr_reports"("user_id", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "students_user_id_key" ON "students"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "students_user_id_idx" ON "students"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "system_settings_user_id_key" ON "system_settings"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "system_settings_user_id_idx" ON "system_settings"("user_id");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'students_user_id_fkey'
    ) THEN
        ALTER TABLE "students"
        ADD CONSTRAINT "students_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'companies_user_id_fkey'
    ) THEN
        ALTER TABLE "companies"
        ADD CONSTRAINT "companies_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'attendance_user_id_fkey'
    ) THEN
        ALTER TABLE "attendance"
        ADD CONSTRAINT "attendance_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'break_records_user_id_fkey'
    ) THEN
        ALTER TABLE "break_records"
        ADD CONSTRAINT "break_records_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'dtr_reports_user_id_fkey'
    ) THEN
        ALTER TABLE "dtr_reports"
        ADD CONSTRAINT "dtr_reports_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'documents_user_id_fkey'
    ) THEN
        ALTER TABLE "documents"
        ADD CONSTRAINT "documents_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'documents_report_id_fkey'
    ) THEN
        ALTER TABLE "documents"
        ADD CONSTRAINT "documents_report_id_fkey"
        FOREIGN KEY ("report_id") REFERENCES "dtr_reports"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END;
$$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'system_settings_user_id_fkey'
    ) THEN
        ALTER TABLE "system_settings"
        ADD CONSTRAINT "system_settings_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "app_users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- Link application users to Supabase Auth identities
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'app_users_id_fkey'
    ) THEN
        ALTER TABLE "app_users"
        ADD CONSTRAINT "app_users_id_fkey"
        FOREIGN KEY ("id") REFERENCES "auth"."users"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END;
$$;

-- Remove the previous global singleton constraint
ALTER TABLE "system_settings"
DROP CONSTRAINT IF EXISTS "system_settings_singleton_id";

-- Add application configuration constraints
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'app_config_singleton_id'
    ) THEN
        ALTER TABLE "app_config"
        ADD CONSTRAINT "app_config_singleton_id"
        CHECK ("id" = '00000000-0000-0000-0000-000000000002');
    END IF;
END;
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'app_config_max_users_positive'
    ) THEN
        ALTER TABLE "app_config"
        ADD CONSTRAINT "app_config_max_users_positive"
        CHECK ("max_users" > 0);
    END IF;
END;
$$;

INSERT INTO "app_config" (
    "id",
    "max_users",
    "setup_complete",
    "updated_at"
)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    1,
    false,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;

-- Enforce the configured maximum account count
CREATE OR REPLACE FUNCTION "public"."enforce_app_user_limit"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF (
        SELECT count(*)
        FROM "public"."app_users"
    ) >= (
        SELECT "max_users"
        FROM "public"."app_config"
        WHERE "id" = '00000000-0000-0000-0000-000000000002'
    ) THEN
        RAISE EXCEPTION 'Maximum authorized user count reached';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "app_users_enforce_limit"
ON "public"."app_users";

CREATE TRIGGER "app_users_enforce_limit"
BEFORE INSERT ON "public"."app_users"
FOR EACH ROW
EXECUTE FUNCTION "public"."enforce_app_user_limit"();

-- Enable RLS as defense-in-depth for direct Supabase clients
ALTER TABLE "public"."app_users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."students" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."companies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."attendance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."break_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."dtr_reports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."system_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."app_config" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "app_users_select_own" ON "public"."app_users";

CREATE POLICY "app_users_select_own"
ON "public"."app_users"
FOR SELECT
TO authenticated
USING ("id" = auth.uid());

DROP POLICY IF EXISTS "students_select_own" ON "public"."students";

CREATE POLICY "students_select_own"
ON "public"."students"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "students_insert_own" ON "public"."students";

CREATE POLICY "students_insert_own"
ON "public"."students"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "students_update_own" ON "public"."students";

CREATE POLICY "students_update_own"
ON "public"."students"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "students_delete_own" ON "public"."students";

CREATE POLICY "students_delete_own"
ON "public"."students"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "companies_select_own" ON "public"."companies";

CREATE POLICY "companies_select_own"
ON "public"."companies"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "companies_insert_own" ON "public"."companies";

CREATE POLICY "companies_insert_own"
ON "public"."companies"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "companies_update_own" ON "public"."companies";

CREATE POLICY "companies_update_own"
ON "public"."companies"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "companies_delete_own" ON "public"."companies";

CREATE POLICY "companies_delete_own"
ON "public"."companies"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "attendance_select_own" ON "public"."attendance";

CREATE POLICY "attendance_select_own"
ON "public"."attendance"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "attendance_insert_own" ON "public"."attendance";

CREATE POLICY "attendance_insert_own"
ON "public"."attendance"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "attendance_update_own" ON "public"."attendance";

CREATE POLICY "attendance_update_own"
ON "public"."attendance"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "attendance_delete_own" ON "public"."attendance";

CREATE POLICY "attendance_delete_own"
ON "public"."attendance"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "break_records_select_own" ON "public"."break_records";

CREATE POLICY "break_records_select_own"
ON "public"."break_records"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "break_records_insert_own" ON "public"."break_records";

CREATE POLICY "break_records_insert_own"
ON "public"."break_records"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "break_records_update_own" ON "public"."break_records";

CREATE POLICY "break_records_update_own"
ON "public"."break_records"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "break_records_delete_own" ON "public"."break_records";

CREATE POLICY "break_records_delete_own"
ON "public"."break_records"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "dtr_reports_select_own" ON "public"."dtr_reports";

CREATE POLICY "dtr_reports_select_own"
ON "public"."dtr_reports"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "dtr_reports_insert_own" ON "public"."dtr_reports";

CREATE POLICY "dtr_reports_insert_own"
ON "public"."dtr_reports"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "dtr_reports_update_own" ON "public"."dtr_reports";

CREATE POLICY "dtr_reports_update_own"
ON "public"."dtr_reports"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "dtr_reports_delete_own" ON "public"."dtr_reports";

CREATE POLICY "dtr_reports_delete_own"
ON "public"."dtr_reports"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "system_settings_select_own" ON "public"."system_settings";

CREATE POLICY "system_settings_select_own"
ON "public"."system_settings"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "system_settings_insert_own" ON "public"."system_settings";

CREATE POLICY "system_settings_insert_own"
ON "public"."system_settings"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "system_settings_update_own" ON "public"."system_settings";

CREATE POLICY "system_settings_update_own"
ON "public"."system_settings"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "system_settings_delete_own" ON "public"."system_settings";

CREATE POLICY "system_settings_delete_own"
ON "public"."system_settings"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "documents_select_own" ON "public"."documents";

CREATE POLICY "documents_select_own"
ON "public"."documents"
FOR SELECT
TO authenticated
USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "documents_insert_own" ON "public"."documents";

CREATE POLICY "documents_insert_own"
ON "public"."documents"
FOR INSERT
TO authenticated
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "documents_update_own" ON "public"."documents";

CREATE POLICY "documents_update_own"
ON "public"."documents"
FOR UPDATE
TO authenticated
USING ("user_id" = auth.uid())
WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "documents_delete_own" ON "public"."documents";

CREATE POLICY "documents_delete_own"
ON "public"."documents"
FOR DELETE
TO authenticated
USING ("user_id" = auth.uid());
