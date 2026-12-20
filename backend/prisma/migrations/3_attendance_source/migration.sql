-- CreateEnum
CREATE TYPE "attendance_source" AS ENUM ('ONLINE', 'MANUAL', 'OCR_IMPORT');

-- AlterTable
ALTER TABLE "attendance"
ADD COLUMN "source" "attendance_source" NOT NULL DEFAULT 'ONLINE';
