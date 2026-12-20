import { z } from "zod";

export const documentCreateSchema = z
  .object({
    storagePath: z.string().trim().min(1).max(500),
    fileName: z.string().trim().min(1).max(255),
    mimeType: z.enum([
      "application/pdf",
      "image/jpeg",
      "image/png",
    ]),
    sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
  })
  .strict();

export type DocumentCreateInput = z.infer<typeof documentCreateSchema>;
