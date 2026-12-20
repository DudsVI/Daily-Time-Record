import { z } from "zod";

export const summaryStudentIdSchema = z.object({
  studentId: z.uuid(),
});

export const weeklyQuerySchema = z.object({
  date: z.iso.date(),
});

export const monthlyQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().positive(),
});

export type WeeklyQueryInput = z.infer<typeof weeklyQuerySchema>;
export type MonthlyQueryInput = z.infer<typeof monthlyQuerySchema>;
