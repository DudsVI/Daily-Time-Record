import { z } from "zod";

export const DEFAULT_CERTIFICATION_TEXT =
  "I hereby certify that the information stated above is true and correct and that the rendered hours reflect my actual attendance during my On-the-Job Training.";

export const settingsUpsertSchema = z
  .object({
    requiredOjtHours: z.number().int().positive(),
    certificationText: z
      .string()
      .trim()
      .min(1)
      .default(DEFAULT_CERTIFICATION_TEXT),
    paperSize: z.enum(["A4", "LETTER", "LEGAL"]).default("A4"),
    weeklyStartDay: z.number().int().min(0).max(6).default(1),
  })
  .strict();

export type SettingsUpsertInput = z.infer<typeof settingsUpsertSchema>;
