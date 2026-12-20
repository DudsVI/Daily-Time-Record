-- Apply only after single-user setup has assigned every existing record.
ALTER TABLE "attendance"
ALTER COLUMN "user_id" SET NOT NULL;

ALTER TABLE "break_records"
ALTER COLUMN "user_id" SET NOT NULL;

ALTER TABLE "companies"
ALTER COLUMN "user_id" SET NOT NULL;

ALTER TABLE "dtr_reports"
ALTER COLUMN "user_id" SET NOT NULL;

ALTER TABLE "students"
ALTER COLUMN "user_id" SET NOT NULL;

ALTER TABLE "system_settings"
ALTER COLUMN "user_id" SET NOT NULL;
