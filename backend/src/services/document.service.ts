import { prisma } from "../lib/prisma.js";
import type { DocumentCreateInput } from "../schemas/document.schema.js";
import { AppError } from "../utils/app-error.js";

export const documentService = {
  create(input: DocumentCreateInput, userId: string) {
    if (!input.storagePath.startsWith(`${userId}/`)) {
      throw new AppError(
        400,
        "Document storage path does not belong to this account",
      );
    }

    return prisma.document.create({
      data: {
        userId,
        storagePath: input.storagePath,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
      },
    });
  },
};
