import { z } from "zod";

const companyFields = {
  companyName: z.string().trim().min(1).max(200),
  department: z.string().trim().min(1).max(200),
  supervisorName: z.string().trim().min(1).max(200),
};

export const companyCreateSchema = z
  .object({
    studentId: z.uuid(),
    ...companyFields,
  })
  .strict();

export const companyUpdateSchema = z
  .object(companyFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const companyStudentIdSchema = z.object({
  studentId: z.uuid(),
});

export type CompanyCreateInput = z.infer<typeof companyCreateSchema>;
export type CompanyUpdateInput = z.infer<typeof companyUpdateSchema>;
