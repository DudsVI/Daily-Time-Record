import { z } from "zod";
import { breakCreateSchema } from "./break-record.schema.js";
import { parseTimeToMinutes } from "../utils/time.js";

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm time format");

const attendanceStatusSchema = z.enum([
  "PRESENT",
  "ABSENT",
  "INCOMPLETE",
  "HOLIDAY",
  "REST_DAY",
]);

const attendanceSourceSchema = z.enum([
  "ONLINE",
  "MANUAL",
  "OCR_IMPORT",
]);

const attendanceFields = {
  workDate: z.iso.date(),
  timeIn: timeSchema.nullable().optional(),
  timeOut: timeSchema.nullable().optional(),
  status: attendanceStatusSchema,
  remarks: z.string().trim().max(500).nullable().optional(),
  source: attendanceSourceSchema.default("ONLINE"),
  breaks: z.array(breakCreateSchema).optional(),
};

export const attendanceCreateSchema = z
  .object({
    studentId: z.uuid(),
    ...attendanceFields,
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.status === "PRESENT" &&
      (value.timeIn == null || value.timeOut == null)
    ) {
      context.addIssue({
        code: "custom",
        message: "PRESENT records require time-in and time-out",
      });
    }

    if (value.timeIn && value.timeOut) {
      if (
        parseTimeToMinutes(value.timeOut) <=
        parseTimeToMinutes(value.timeIn)
      ) {
        context.addIssue({
          code: "custom",
          message: "Time-out must be later than time-in",
        });
      }
    }

    if (value.breaks?.length && value.status !== "PRESENT") {
      context.addIssue({
        code: "custom",
        message: "Breaks require a PRESENT attendance record",
      });
    }

    if (value.breaks?.length && value.timeIn && value.timeOut) {
      const sortedBreaks = [...value.breaks].sort(
        (left, right) =>
          parseTimeToMinutes(left.breakStart) -
          parseTimeToMinutes(right.breakStart),
      );
      let previousEnd = -1;

      for (const breakRecord of sortedBreaks) {
        const breakStart = parseTimeToMinutes(breakRecord.breakStart);
        const breakEnd = parseTimeToMinutes(breakRecord.breakEnd);

        if (
          breakStart < parseTimeToMinutes(value.timeIn) ||
          breakEnd > parseTimeToMinutes(value.timeOut)
        ) {
          context.addIssue({
            code: "custom",
            message: "Break must fit within attendance time",
          });
          break;
        }

        if (breakStart < previousEnd) {
          context.addIssue({
            code: "custom",
            message: "Break times cannot overlap",
          });
          break;
        }

        previousEnd = breakEnd;
      }
    }
  });

export const attendanceUpdateSchema = z
  .object({
    workDate: attendanceFields.workDate,
    timeIn: attendanceFields.timeIn,
    timeOut: attendanceFields.timeOut,
    status: attendanceFields.status,
    remarks: attendanceFields.remarks,
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const attendanceIdSchema = z.object({
  id: z.uuid(),
});

export const attendanceQuickActionSchema = z
  .object({
    action: z.enum(["TIME_IN", "BREAK_START", "BREAK_END", "TIME_OUT"]),
  })
  .strict();

export const attendanceImportSchema = z
  .object({
    rows: z.array(attendanceCreateSchema).min(1).max(100),
  })
  .strict();

export const attendanceQuerySchema = z
  .object({
    studentId: z.uuid(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.from == null ||
      value.to == null ||
      value.from <= value.to,
    {
      message: "from must be before or equal to to",
    },
  );

export type AttendanceCreateInput = z.infer<typeof attendanceCreateSchema>;
export type AttendanceUpdateInput = z.infer<typeof attendanceUpdateSchema>;
export type AttendanceQueryInput = z.infer<typeof attendanceQuerySchema>;
export type AttendanceQuickActionInput = z.infer<
  typeof attendanceQuickActionSchema
>;
export type AttendanceImportInput = z.infer<
  typeof attendanceImportSchema
>;
