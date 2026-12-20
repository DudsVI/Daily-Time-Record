import { z } from "zod";

export const reportGenerateSchema = z
  .object({
    studentId: z.uuid(),
    month: z.number().int().min(1).max(12),
    year: z.number().int().positive(),
  })
  .strict();

export const reportQuerySchema = z
  .object({
    studentId: z.uuid(),
  })
  .strict();

export const reportIdSchema = z.object({
  id: z.uuid(),
});

export type ReportGenerateInput = z.infer<typeof reportGenerateSchema>;
