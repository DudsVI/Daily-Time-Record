import { utc } from "@date-fns/utc";
import { endOfMonth, startOfMonth } from "date-fns";
import { prisma } from "../lib/prisma.js";
import type { ReportGenerateInput } from "../schemas/report.schema.js";
import { AppError } from "../utils/app-error.js";
import {
  dateOnlyToDate,
  formatDateOnly,
  formatTime,
} from "../utils/time.js";
import { settingsService } from "./settings.service.js";
import { summaryService } from "./summary.service.js";

function monthDate(year: number, month: number): Date {
  return dateOnlyToDate(
    `${year}-${String(month).padStart(2, "0")}-01`,
  );
}

export const reportService = {
  async generate(input: ReportGenerateInput, userId: string) {
    const existing = await prisma.dtrReport.findUnique({
      where: {
        userId_month_year: {
          userId,
          month: input.month,
          year: input.year,
        },
      },
    });

    if (existing) {
      return existing;
    }

    const student = await prisma.student.findUnique({
      where: { userId },
    });

    if (!student) {
      throw new AppError(404, "Student not found");
    }

    const company = await prisma.company.findFirst({
      where: {
        studentId: student.id,
        userId,
      },
    });

    if (!company) {
      throw new AppError(400, "Company information is required");
    }

    const settings = await settingsService.get(userId);
    const reportingPeriodStart = startOfMonth(
      utc(monthDate(input.year, input.month)),
      { in: utc },
    );
    const reportingPeriodEnd = endOfMonth(
      utc(monthDate(input.year, input.month)),
      { in: utc },
    );
    const attendanceRecords = await prisma.attendance.findMany({
      where: {
        studentId: student.id,
        userId,
        workDate: {
          gte: reportingPeriodStart,
          lte: reportingPeriodEnd,
        },
        status: "PRESENT",
        timeIn: { not: null },
        timeOut: { not: null },
        renderedMinutes: { gte: 0 },
      },
      include: {
        breaks: {
          orderBy: {
            breakStart: "asc",
          },
        },
      },
      orderBy: {
        workDate: "asc",
      },
    });
    const monthlySummary = await summaryService.monthly(
      userId,
      {
        month: input.month,
        year: input.year,
      },
    );
    const overallSummary = await summaryService.overall(userId);
    const weeklySummaryByStart = new Map<
      string,
      Awaited<ReturnType<typeof summaryService.weekly>>
    >();

    for (const attendance of attendanceRecords) {
      const date = formatDateOnly(attendance.workDate);
      const weeklySummary = await summaryService.weekly(
        userId,
        { date },
      );
      weeklySummaryByStart.set(
        weeklySummary.weekStart,
        weeklySummary,
      );
    }

    const reportSnapshot = {
      student: {
        fullName: student.fullName,
        studentNumber: student.studentNumber,
        courseSection: student.courseSection,
        schoolName: student.schoolName,
        requiredOjtHours: student.requiredOjtHours,
      },
      company: {
        companyName: company.companyName,
        department: company.department,
        supervisorName: company.supervisorName,
      },
      month: input.month,
      year: input.year,
      reportingPeriodStart: formatDateOnly(reportingPeriodStart),
      reportingPeriodEnd: formatDateOnly(reportingPeriodEnd),
      attendance: attendanceRecords.map((attendance) => ({
        workDate: formatDateOnly(attendance.workDate),
        timeIn: attendance.timeIn ? formatTime(attendance.timeIn) : null,
        timeOut: attendance.timeOut ? formatTime(attendance.timeOut) : null,
        status: attendance.status,
        source: attendance.source,
        remarks: attendance.remarks,
        breaks: attendance.breaks.map((breakRecord) => ({
          breakStart: formatTime(breakRecord.breakStart),
          breakEnd: breakRecord.breakEnd ? formatTime(breakRecord.breakEnd) : "",
          durationMinutes: breakRecord.durationMinutes,
        })),
        breakDurationMinutes: attendance.breaks.reduce(
          (total, breakRecord) =>
            total + breakRecord.durationMinutes,
          0,
        ),
        renderedMinutes: attendance.renderedMinutes,
      })),
      weeklySummaries: Array.from(
        weeklySummaryByStart.values(),
      ),
      monthlySummary,
      overallSummary,
      certificationText: settings.certificationText,
      paperSize: settings.paperSize,
      generatedAt: new Date().toISOString(),
    };

    return prisma.dtrReport.create({
      data: {
        studentId: student.id,
        userId,
        month: input.month,
        year: input.year,
        reportingPeriodStart,
        reportingPeriodEnd,
        totalRenderedMinutes:
          monthlySummary.totalRenderedMinutes,
        reportSnapshot,
      },
    });
  },

  findHistory(userId: string) {
    return prisma.dtrReport.findMany({
      where: { userId },
      orderBy: {
        generatedAt: "desc",
      },
    });
  },

  async findById(id: string, userId: string) {
    const report = await prisma.dtrReport.findFirst({
      where: { id, userId },
    });

    if (!report) {
      throw new AppError(404, "Report not found");
    }

    return report;
  },
};
