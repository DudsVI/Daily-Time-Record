import { z } from "zod";
import { parseTimeToMinutes } from "../utils/time.js";

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm time format");

const breakFields = {
  breakStart: timeSchema,
  breakEnd: timeSchema,
};

export const breakCreateSchema = z
  .object(breakFields)
  .strict()
  .refine(
    (value) =>
      parseTimeToMinutes(value.breakEnd) >
      parseTimeToMinutes(value.breakStart),
    {
      message: "Break end must be later than break start",
    },
  );

export const breakUpdateSchema = z
  .object(breakFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const attendanceIdSchema = z.object({
  attendanceId: z.uuid(),
});

export const breakIdSchema = z.object({
  id: z.uuid(),
});

export type BreakCreateInput = z.infer<typeof breakCreateSchema>;
export type BreakUpdateInput = z.infer<typeof breakUpdateSchema>;
