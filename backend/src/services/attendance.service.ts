import { prisma } from "../lib/prisma.js";
import type {
  AttendanceCreateInput,
  AttendanceQueryInput,
  AttendanceUpdateInput,
} from "../schemas/attendance.schema.js";
import { AppError } from "../utils/app-error.js";
import {
  dateOnlyToDate,
  dateToMinutes,
  timeToDate,
} from "../utils/time.js";

function calculateRenderedMinutes(
  status: string,
  timeIn: Date | null,
  timeOut: Date | null,
  breakMinutes: number,
): number {
  if (status !== "PRESENT") {
    return 0;
  }

  if (!timeIn || !timeOut) {
    throw new AppError(400, "PRESENT records require time-in and time-out");
  }

  const renderedMinutes =
    dateToMinutes(timeOut) - dateToMinutes(timeIn) - breakMinutes;

  if (renderedMinutes < 0) {
    throw new AppError(400, "Rendered minutes cannot be negative");
  }

  return renderedMinutes;
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

export const attendanceService = {
  async create(input: AttendanceCreateInput, userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });

    if (!student) {
      throw new AppError(404, "Student profile not found");
    }

    const timeIn = input.timeIn ? timeToDate(input.timeIn) : null;
    const timeOut = input.timeOut ? timeToDate(input.timeOut) : null;
    const renderedMinutes = calculateRenderedMinutes(
      input.status,
      timeIn,
      timeOut,
      0,
    );

    return prisma.attendance.create({
      data: {
        studentId: student.id,
        userId,
        workDate: dateOnlyToDate(input.workDate),
        timeIn,
        timeOut,
        status: input.status,
        remarks: input.remarks,
        renderedMinutes,
      },
    });
  },

  async findMany(query: AttendanceQueryInput, userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });

    if (!student) {
      throw new AppError(404, "Student profile not found");
    }

    return prisma.attendance.findMany({
      where: {
        studentId: student.id,
        userId,
        workDate:
          query.from || query.to
            ? {
                gte: query.from ? dateOnlyToDate(query.from) : undefined,
                lte: query.to ? dateOnlyToDate(query.to) : undefined,
              }
            : undefined,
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
  },

  async findById(id: string, userId: string) {
    const attendance = await prisma.attendance.findFirst({
      where: { id, userId },
      include: {
        breaks: {
          orderBy: {
            breakStart: "asc",
          },
        },
      },
    });

    if (!attendance) {
      throw new AppError(404, "Attendance record not found");
    }

    return attendance;
  },

  async update(
    id: string,
    userId: string,
    input: AttendanceUpdateInput,
  ) {
    const current = await prisma.attendance.findFirst({
      where: { id, userId },
      include: {
        breaks: true,
      },
    });

    if (!current) {
      throw new AppError(404, "Attendance record not found");
    }

    const status = input.status ?? current.status;
    const timeIn =
      hasOwn(input, "timeIn")
        ? input.timeIn
          ? timeToDate(input.timeIn)
          : null
        : current.timeIn;
    const timeOut =
      hasOwn(input, "timeOut")
        ? input.timeOut
          ? timeToDate(input.timeOut)
          : null
        : current.timeOut;
    const breakMinutes = current.breaks.reduce(
      (total, record) => total + record.durationMinutes,
      0,
    );
    const renderedMinutes = calculateRenderedMinutes(
      status,
      timeIn,
      timeOut,
      breakMinutes,
    );

    return prisma.attendance.update({
      where: { id },
      data: {
        workDate:
          input.workDate === undefined
            ? undefined
            : dateOnlyToDate(input.workDate),
        timeIn,
        timeOut,
        status,
        remarks:
          input.remarks === undefined ? undefined : input.remarks,
        renderedMinutes,
      },
    });
  },

  async delete(id: string, userId: string) {
    const current = await prisma.attendance.findFirst({
      where: { id, userId },
    });

    if (!current) {
      throw new AppError(404, "Attendance record not found");
    }

    return prisma.attendance.delete({
      where: { id },
    });
  },
};
