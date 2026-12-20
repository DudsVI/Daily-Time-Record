import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import type {
  BreakCreateInput,
  BreakUpdateInput,
} from "../schemas/break-record.schema.js";
import { AppError } from "../utils/app-error.js";
import {
  dateToMinutes,
  parseTimeToMinutes,
  timeToDate,
} from "../utils/time.js";

type AttendanceWithBreaks = Prisma.AttendanceGetPayload<{
  include: {
    breaks: true;
  };
}>;

function calculateRenderedMinutes(
  attendance: AttendanceWithBreaks,
  breakMinutes: number,
): number {
  if (attendance.status !== "PRESENT") {
    return 0;
  }

  if (!attendance.timeIn || !attendance.timeOut) {
    throw new AppError(400, "PRESENT records require time-in and time-out");
  }

  const renderedMinutes =
    dateToMinutes(attendance.timeOut) -
    dateToMinutes(attendance.timeIn) -
    breakMinutes;

  if (renderedMinutes < 0) {
    throw new AppError(400, "Rendered minutes cannot be negative");
  }

  return renderedMinutes;
}

function validateBreak(
  attendance: AttendanceWithBreaks,
  breakStart: Date,
  breakEnd: Date,
  excludedBreakId?: string,
): void {
  if (attendance.status !== "PRESENT") {
    throw new AppError(400, "Breaks require a PRESENT attendance record");
  }

  if (!attendance.timeIn || !attendance.timeOut) {
    throw new AppError(400, "PRESENT records require time-in and time-out");
  }

  if (
    breakStart < attendance.timeIn ||
    breakEnd > attendance.timeOut ||
    breakEnd <= breakStart
  ) {
    throw new AppError(400, "Break must fit within attendance time");
  }

  const overlaps = attendance.breaks.some(
    (record) =>
      record.id !== excludedBreakId &&
      record.breakEnd !== null &&
      breakStart < record.breakEnd &&
      breakEnd > record.breakStart,
  );

  if (overlaps) {
    throw new AppError(409, "Break time overlaps an existing break");
  }
}

async function findAttendanceWithBreaks(
  attendanceId: string,
  userId: string,
): Promise<AttendanceWithBreaks> {
  const attendance = await prisma.attendance.findFirst({
    where: { id: attendanceId, userId },
    include: {
      breaks: true,
    },
  });

  if (!attendance) {
    throw new AppError(404, "Attendance record not found");
  }

  return attendance;
}

export const breakRecordService = {
  async create(
    attendanceId: string,
    userId: string,
    input: BreakCreateInput,
  ) {
    const attendance = await findAttendanceWithBreaks(
      attendanceId,
      userId,
    );
    const breakStart = timeToDate(input.breakStart);
    const breakEnd = timeToDate(input.breakEnd);

    validateBreak(attendance, breakStart, breakEnd);

    const durationMinutes =
      parseTimeToMinutes(input.breakEnd) -
      parseTimeToMinutes(input.breakStart);

    return prisma.$transaction(async (transaction) => {
      const breakRecord = await transaction.breakRecord.create({
        data: {
          attendanceId,
          userId,
          breakStart,
          breakEnd,
          durationMinutes,
        },
      });
      const breakMinutes =
        attendance.breaks.reduce(
          (total, record) => total + record.durationMinutes,
          0,
        ) + durationMinutes;
      const renderedMinutes = calculateRenderedMinutes(
        attendance,
        breakMinutes,
      );

      await transaction.attendance.update({
        where: { id: attendanceId },
        data: { renderedMinutes },
      });

      return breakRecord;
    });
  },

  async findMany(attendanceId: string, userId: string) {
    await findAttendanceWithBreaks(attendanceId, userId);

    return prisma.breakRecord.findMany({
      where: { attendanceId, userId },
      orderBy: {
        breakStart: "asc",
      },
    });
  },

  async update(
    id: string,
    userId: string,
    input: BreakUpdateInput,
  ) {
    const current = await prisma.breakRecord.findFirst({
      where: { id, userId },
      include: {
        attendance: {
          include: {
            breaks: true,
          },
        },
      },
    });

    if (!current) {
      throw new AppError(404, "Break record not found");
    }

    const breakStart = input.breakStart
      ? timeToDate(input.breakStart)
      : current.breakStart;
    const breakEnd = input.breakEnd
      ? timeToDate(input.breakEnd)
      : current.breakEnd;

    if (!breakEnd) {
      throw new AppError(400, "Break end time is required");
    }

    validateBreak(
      current.attendance,
      breakStart,
      breakEnd,
      current.id,
    );

    const durationMinutes =
      dateToMinutes(breakEnd) - dateToMinutes(breakStart);
    const breakMinutes =
      current.attendance.breaks.reduce(
        (total, record) =>
          total +
          (record.id === current.id ? 0 : record.durationMinutes),
        0,
      ) + durationMinutes;
    const renderedMinutes = calculateRenderedMinutes(
      current.attendance,
      breakMinutes,
    );

    return prisma.$transaction(async (transaction) => {
      const breakRecord = await transaction.breakRecord.update({
        where: { id },
        data: {
          breakStart,
          breakEnd,
          durationMinutes,
        },
      });

      await transaction.attendance.update({
        where: { id: current.attendanceId },
        data: { renderedMinutes },
      });

      return breakRecord;
    });
  },

  async delete(id: string, userId: string) {
    const current = await prisma.breakRecord.findFirst({
      where: { id, userId },
      include: {
        attendance: {
          include: {
            breaks: true,
          },
        },
      },
    });

    if (!current) {
      throw new AppError(404, "Break record not found");
    }

    if (current.attendance.status !== "PRESENT") {
      await prisma.breakRecord.delete({
        where: { id },
      });
      return;
    }

    const breakMinutes = current.attendance.breaks.reduce(
      (total, record) =>
        total +
        (record.id === current.id ? 0 : record.durationMinutes),
      0,
    );
    const renderedMinutes = calculateRenderedMinutes(
      current.attendance,
      breakMinutes,
    );

    return prisma.$transaction(async (transaction) => {
      await transaction.breakRecord.delete({
        where: { id },
      });
      await transaction.attendance.update({
        where: { id: current.attendanceId },
        data: { renderedMinutes },
      });
    });
  },
};
