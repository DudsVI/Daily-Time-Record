-- Allow open (in-progress) live breaks where break_end is set on Break End.
ALTER TABLE "break_records"
ALTER COLUMN "break_end" DROP NOT NULL;

ALTER TABLE "break_records"
DROP CONSTRAINT IF EXISTS "break_end_after_start";

ALTER TABLE "break_records"
ADD CONSTRAINT "break_end_after_start"
CHECK ("break_end" IS NULL OR "break_end" >= "break_start");
