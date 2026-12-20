import { z } from "zod";

const studentFields = {
  fullName: z.string().trim().min(1).max(200),
  studentNumber: z.string().trim().min(1).max(50),
  courseSection: z.string().trim().min(1).max(100),
  schoolName: z.string().trim().min(1).max(200),
  requiredOjtHours: z.number().int().positive(),
};

export const studentCreateSchema = z.object(studentFields).strict();

export const studentUpdateSchema = z
  .object(studentFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const studentIdSchema = z.object({
  id: z.uuid(),
});

export type StudentCreateInput = z.infer<typeof studentCreateSchema>;
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>;
