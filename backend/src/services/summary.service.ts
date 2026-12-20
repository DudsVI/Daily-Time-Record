import {
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { utc } from "@date-fns/utc";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import type {
  MonthlyQueryInput,
  WeeklyQueryInput,
} from "../schemas/summary.schema.js";
import { AppError } from "../utils/app-error.js";
import { dateOnlyToDate } from "../utils/time.js";
import { settingsService } from "./settings.service.js";

function toWeekStartsOn(value: number): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  switch (value) {
    case 0:
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
      return value;
    default:
      throw new AppError(500, "Invalid configured weekly start day");
  }
}

function validAttendanceWhere(
  workDate?: Prisma.DateTimeFilter,
): Prisma.AttendanceWhereInput {
  return {
    status: "PRESENT",
    timeIn: { not: null },
    timeOut: { not: null },
    renderedMinutes: { gte: 0 },
    workDate,
  };
}

async function findStudent(userId: string) {
  const student = await prisma.student.findUnique({
    where: { userId },
  });

  if (!student) {
    throw new AppError(404, "Student not found");
  }

  return student;
}

async function sumRenderedMinutes(
  userId: string,
  workDate?: Prisma.DateTimeFilter,
): Promise<number> {
  const result = await prisma.attendance.aggregate({
    where: {
      userId,
      ...validAttendanceWhere(workDate),
    },
    _sum: {
      renderedMinutes: true,
    },
  });

  return result._sum.renderedMinutes ?? 0;
}

function formatDate(value: Date): string {
  return format(value, "yyyy-MM-dd", { in: utc });
}

export const summaryService = {
  async weekly(userId: string, query: WeeklyQueryInput) {
    await findStudent(userId);
    const settings = await settingsService.get(userId);
    const selectedDate = utc(dateOnlyToDate(query.date));
    const weekStartsOn = toWeekStartsOn(settings.weeklyStartDay);
    const weekStart = startOfWeek(selectedDate, {
      weekStartsOn,
      in: utc,
    });
    const weekEnd = endOfWeek(selectedDate, {
      weekStartsOn,
      in: utc,
    });
    const totalRenderedMinutes = await sumRenderedMinutes(userId, {
      gte: weekStart,
      lte: weekEnd,
    });

    return {
      weekStart: formatDate(weekStart),
      weekEnd: formatDate(weekEnd),
      weeklyStartDay: settings.weeklyStartDay,
      totalRenderedMinutes,
      totalRenderedHours: totalRenderedMinutes / 60,
    };
  },

  async monthly(userId: string, query: MonthlyQueryInput) {
    await findStudent(userId);
    const monthDate = dateOnlyToDate(
      `${query.year}-${String(query.month).padStart(2, "0")}-01`,
    );
    const monthStart = startOfMonth(utc(monthDate), { in: utc });
    const monthEnd = endOfMonth(utc(monthDate), { in: utc });
    const totalRenderedMinutes = await sumRenderedMinutes(userId, {
      gte: monthStart,
      lte: monthEnd,
    });

    return {
      month: query.month,
      year: query.year,
      reportingPeriodStart: formatDate(monthStart),
      reportingPeriodEnd: formatDate(monthEnd),
      totalRenderedMinutes,
      totalRenderedHours: totalRenderedMinutes / 60,
    };
  },

  async overall(userId: string) {
    const student = await findStudent(userId);
    const totalRenderedMinutes = await sumRenderedMinutes(userId);
    const requiredMinutes = student.requiredOjtHours * 60;
    const remainingRequiredMinutes = Math.max(
      0,
      requiredMinutes - totalRenderedMinutes,
    );

    return {
      requiredOjtHours: student.requiredOjtHours,
      requiredOjtMinutes: requiredMinutes,
      totalRenderedMinutes,
      totalRenderedHours: totalRenderedMinutes / 60,
      remainingRequiredMinutes,
      remainingRequiredHours: remainingRequiredMinutes / 60,
    };
  },
};
