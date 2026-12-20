import { z } from "zod";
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

const attendanceFields = {
  workDate: z.iso.date(),
  timeIn: timeSchema.nullable().optional(),
  timeOut: timeSchema.nullable().optional(),
  status: attendanceStatusSchema,
  remarks: z.string().trim().max(500).nullable().optional(),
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
