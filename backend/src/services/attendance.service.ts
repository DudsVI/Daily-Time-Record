import { prisma } from "../lib/prisma.js";
import type {
  AttendanceCreateInput,
  AttendanceImportInput,
  AttendanceQuickActionInput,
  AttendanceQueryInput,
  AttendanceUpdateInput,
} from "../schemas/attendance.schema.js";
import { AppError } from "../utils/app-error.js";
import { getCurrentLocalDateTime } from "../utils/current-time.js";
import { env } from "../config/env.js";
import {
  dateOnlyToDate,
  dateToMinutes,
  parseTimeToMinutes,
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
    const breakMinutes =
      input.breaks?.reduce(
        (total, breakRecord) =>
          total +
          parseTimeToMinutes(breakRecord.breakEnd) -
          parseTimeToMinutes(breakRecord.breakStart),
        0,
      ) ?? 0;
    const renderedMinutes = calculateRenderedMinutes(
      input.status,
      timeIn,
      timeOut,
      breakMinutes,
    );

    return prisma.$transaction(async (transaction) => {
      const attendance = await transaction.attendance.create({
        data: {
          studentId: student.id,
          userId,
          workDate: dateOnlyToDate(input.workDate),
          timeIn,
          timeOut,
          status: input.status,
          remarks: input.remarks,
          source: input.source,
          renderedMinutes,
        },
      });

      if (input.breaks?.length) {
        await transaction.breakRecord.createMany({
          data: input.breaks.map((breakRecord) => ({
            attendanceId: attendance.id,
            userId,
            breakStart: timeToDate(breakRecord.breakStart),
            breakEnd: timeToDate(breakRecord.breakEnd),
            durationMinutes:
              parseTimeToMinutes(breakRecord.breakEnd) -
              parseTimeToMinutes(breakRecord.breakStart),
          })),
        });
      }

      return transaction.attendance.findUniqueOrThrow({
        where: { id: attendance.id },
        include: {
          breaks: {
            orderBy: {
              breakStart: "asc",
            },
          },
        },
      });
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

  async importOcr(
    input: AttendanceImportInput,
    userId: string,
  ) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });

    if (!student) {
      throw new AppError(404, "Student profile not found");
    }

    const workDates = input.rows.map((row) =>
      dateOnlyToDate(row.workDate),
    );
    const existing = await prisma.attendance.findMany({
      where: {
        userId,
        workDate: {
          in: workDates,
        },
      },
      select: {
        workDate: true,
      },
    });

    if (existing.length) {
      throw new AppError(
        409,
        "One or more attendance dates already exist",
      );
    }

    return prisma.$transaction(async (transaction) => {
      const created = [];

      for (const row of input.rows) {
        const timeIn = row.timeIn ? timeToDate(row.timeIn) : null;
        const timeOut = row.timeOut ? timeToDate(row.timeOut) : null;
        const breakMinutes =
          row.breaks?.reduce(
            (total, breakRecord) =>
              total +
              parseTimeToMinutes(breakRecord.breakEnd) -
              parseTimeToMinutes(breakRecord.breakStart),
            0,
          ) ?? 0;
        const renderedMinutes = calculateRenderedMinutes(
          row.status,
          timeIn,
          timeOut,
          breakMinutes,
        );
        const attendance = await transaction.attendance.create({
          data: {
            studentId: student.id,
            userId,
            workDate: dateOnlyToDate(row.workDate),
            timeIn,
            timeOut,
            status: row.status,
            remarks: row.remarks,
            source: "OCR_IMPORT",
            renderedMinutes,
          },
        });

        if (row.breaks?.length) {
          await transaction.breakRecord.createMany({
            data: row.breaks.map((breakRecord) => ({
              attendanceId: attendance.id,
              userId,
              breakStart: timeToDate(breakRecord.breakStart),
              breakEnd: timeToDate(breakRecord.breakEnd),
              durationMinutes:
                parseTimeToMinutes(breakRecord.breakEnd) -
                parseTimeToMinutes(breakRecord.breakStart),
            })),
          });
        }

        created.push(
          await transaction.attendance.findUniqueOrThrow({
            where: { id: attendance.id },
            include: {
              breaks: true,
            },
          }),
        );
      }

      return created;
    });
  },

  async quickAction(
    input: AttendanceQuickActionInput,
    userId: string,
  ) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });

    if (!student) {
      throw new AppError(404, "Student profile not found");
    }

    const current = getCurrentLocalDateTime(env.TIME_ZONE);
    const workDate = dateOnlyToDate(current.workDate);
    const existing = await prisma.attendance.findFirst({
      where: {
        userId,
        workDate,
      },
      include: {
        breaks: {
          orderBy: {
            breakStart: "asc",
          },
        },
      },
    });

    const breaksInclude = {
      breaks: {
        orderBy: {
          breakStart: "asc" as const,
        },
      },
    };

    if (input.action === "TIME_IN") {
      if (existing?.timeIn) {
        return {
          attendance: existing,
          changed: false,
        };
      }

      if (existing) {
        if (existing.status !== "INCOMPLETE") {
          throw new AppError(
            409,
            "This date already has a completed attendance record",
          );
        }

        const attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            timeIn: timeToDate(current.time),
            status: "INCOMPLETE",
            source: "ONLINE",
            renderedMinutes: 0,
          },
          include: breaksInclude,
        });

        return {
          attendance,
          changed: true,
        };
      }

      const attendance = await prisma.attendance.create({
        data: {
          studentId: student.id,
          userId,
          workDate,
          timeIn: timeToDate(current.time),
          timeOut: null,
          status: "INCOMPLETE",
          source: "ONLINE",
          renderedMinutes: 0,
        },
        include: breaksInclude,
      });

      return {
        attendance,
        changed: true,
      };
    }

    if (input.action === "BREAK_START") {
      if (!existing?.timeIn) {
        throw new AppError(
          400,
          "Record Time In before starting a break",
        );
      }

      if (existing.timeOut) {
        throw new AppError(
          400,
          "Cannot start a break after recording Time Out",
        );
      }

      const openBreak = existing.breaks.find(
        (record) => record.breakEnd === null,
      );

      if (openBreak) {
        return {
          attendance: existing,
          changed: false,
        };
      }

      const breakStart = timeToDate(current.time);

      if (breakStart < existing.timeIn) {
        throw new AppError(
          400,
          "Break cannot start earlier than Time In",
        );
      }

      const overlapsCompleted = existing.breaks.some(
        (record) => record.breakEnd !== null && breakStart < record.breakEnd,
      );

      if (overlapsCompleted) {
        throw new AppError(
          409,
          "Wait a moment before starting another break",
        );
      }

      await prisma.breakRecord.create({
        data: {
          attendanceId: existing.id,
          userId,
          breakStart,
          breakEnd: null,
          durationMinutes: 0,
        },
      });

      const attendance = await prisma.attendance.findUniqueOrThrow({
        where: { id: existing.id },
        include: breaksInclude,
      });

      return {
        attendance,
        changed: true,
      };
    }

    if (input.action === "BREAK_END") {
      if (!existing?.timeIn) {
        throw new AppError(
          400,
          "Record Time In before ending a break",
        );
      }

      if (existing.timeOut) {
        return {
          attendance: existing,
          changed: false,
        };
      }

      const openBreak = existing.breaks.find(
        (record) => record.breakEnd === null,
      );

      if (!openBreak) {
        if (existing.breaks.length > 0) {
          return {
            attendance: existing,
            changed: false,
          };
        }

        throw new AppError(
          400,
          "Start a break before recording Break End",
        );
      }

      const breakEnd = timeToDate(current.time);

      if (breakEnd < openBreak.breakStart) {
        throw new AppError(
          400,
          "Break end cannot be earlier than break start",
        );
      }

      const durationMinutes = Math.max(
        0,
        dateToMinutes(breakEnd) - dateToMinutes(openBreak.breakStart),
      );

      await prisma.breakRecord.update({
        where: { id: openBreak.id },
        data: {
          breakEnd,
          durationMinutes,
        },
      });

      const attendance = await prisma.attendance.findUniqueOrThrow({
        where: { id: existing.id },
        include: breaksInclude,
      });

      return {
        attendance,
        changed: true,
      };
    }

    if (!existing?.timeIn) {
      throw new AppError(
        400,
        "Record Time In before recording Time Out",
      );
    }

    if (existing.timeOut) {
      return {
        attendance: existing,
        changed: false,
      };
    }

    if (existing.breaks.some((record) => record.breakEnd === null)) {
      throw new AppError(
        400,
        "End your active break before recording Time Out",
      );
    }

    const timeOut = timeToDate(current.time);

    if (timeOut <= existing.timeIn) {
      throw new AppError(
        400,
        "Time Out must be later than Time In",
      );
    }

    const breakMinutes = existing.breaks.reduce(
      (total, record) => total + record.durationMinutes,
      0,
    );
    const renderedMinutes = calculateRenderedMinutes(
      "PRESENT",
      existing.timeIn,
      timeOut,
      breakMinutes,
    );
    const attendance = await prisma.attendance.update({
      where: { id: existing.id },
      data: {
        timeOut,
        status: "PRESENT",
        renderedMinutes,
      },
      include: breaksInclude,
    });

    return {
      attendance,
      changed: true,
    };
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
    if (
      status === "PRESENT" &&
      current.breaks.some((record) => record.breakEnd === null)
    ) {
      throw new AppError(
        400,
        "End or remove the active break before completing this record",
      );
    }

    if (timeIn && timeOut && timeOut <= timeIn) {
      throw new AppError(400, "Time-out must be later than time-in");
    }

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
      include: {
        breaks: {
          orderBy: {
            breakStart: "asc",
          },
        },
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
