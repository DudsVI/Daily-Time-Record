-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "attendance_status" AS ENUM ('PRESENT', 'ABSENT', 'INCOMPLETE', 'HOLIDAY', 'REST_DAY');

-- CreateTable
CREATE TABLE "students" (
    "id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "student_number" TEXT NOT NULL,
    "course_section" TEXT NOT NULL,
    "school_name" TEXT NOT NULL,
    "required_ojt_hours" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "company_name" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "supervisor_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "work_date" DATE NOT NULL,
    "time_in" TIME(6),
    "time_out" TIME(6),
    "status" "attendance_status" NOT NULL,
    "rendered_minutes" INTEGER NOT NULL DEFAULT 0,
    "remarks" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "break_records" (
    "id" UUID NOT NULL,
    "attendance_id" UUID NOT NULL,
    "break_start" TIME(6) NOT NULL,
    "break_end" TIME(6) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,

    CONSTRAINT "break_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dtr_reports" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "reporting_period_start" DATE NOT NULL,
    "reporting_period_end" DATE NOT NULL,
    "total_rendered_minutes" INTEGER NOT NULL,
    "report_snapshot" JSONB NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dtr_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
    "required_ojt_hours" INTEGER NOT NULL,
    "certification_text" TEXT NOT NULL,
    "paper_size" TEXT NOT NULL DEFAULT 'A4',
    "weekly_start_day" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "students_student_number_key" ON "students"("student_number");

-- CreateIndex
CREATE UNIQUE INDEX "companies_student_id_key" ON "companies"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_student_id_work_date_key" ON "attendance"("student_id", "work_date");

-- CreateIndex
CREATE UNIQUE INDEX "dtr_reports_student_id_month_year_key" ON "dtr_reports"("student_id", "month", "year");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "break_records" ADD CONSTRAINT "break_records_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "attendance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dtr_reports" ADD CONSTRAINT "dtr_reports_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add database constraints
ALTER TABLE "students"
ADD CONSTRAINT "students_required_ojt_hours_positive"
CHECK ("required_ojt_hours" > 0);

ALTER TABLE "attendance"
ADD CONSTRAINT "attendance_rendered_minutes_nonnegative"
CHECK ("rendered_minutes" >= 0);

ALTER TABLE "attendance"
ADD CONSTRAINT "attendance_present_requires_complete_times"
CHECK (
    "status" <> 'PRESENT'
    OR ("time_in" IS NOT NULL AND "time_out" IS NOT NULL)
);

ALTER TABLE "attendance"
ADD CONSTRAINT "attendance_times_ordered"
CHECK (
    "time_in" IS NULL
    OR "time_out" IS NULL
    OR "time_out" > "time_in"
);

ALTER TABLE "break_records"
ADD CONSTRAINT "break_duration_nonnegative"
CHECK ("duration_minutes" >= 0);

ALTER TABLE "break_records"
ADD CONSTRAINT "break_end_after_start"
CHECK ("break_end" > "break_start");

ALTER TABLE "dtr_reports"
ADD CONSTRAINT "dtr_reports_month_valid"
CHECK ("month" >= 1 AND "month" <= 12);

ALTER TABLE "dtr_reports"
ADD CONSTRAINT "dtr_reports_year_valid"
CHECK ("year" > 0);

ALTER TABLE "dtr_reports"
ADD CONSTRAINT "dtr_reports_period_valid"
CHECK ("reporting_period_end" >= "reporting_period_start");

ALTER TABLE "dtr_reports"
ADD CONSTRAINT "dtr_reports_total_nonnegative"
CHECK ("total_rendered_minutes" >= 0);

ALTER TABLE "system_settings"
ADD CONSTRAINT "system_settings_required_hours_positive"
CHECK ("required_ojt_hours" > 0);

ALTER TABLE "system_settings"
ADD CONSTRAINT "system_settings_weekly_start_day_valid"
CHECK ("weekly_start_day" >= 0 AND "weekly_start_day" <= 6);

ALTER TABLE "system_settings"
ADD CONSTRAINT "system_settings_singleton_id"
CHECK ("id" = '00000000-0000-0000-0000-000000000001');
