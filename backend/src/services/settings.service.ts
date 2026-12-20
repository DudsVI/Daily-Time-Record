import { prisma } from "../lib/prisma.js";
import type { SettingsUpsertInput } from "../schemas/settings.schema.js";
import { AppError } from "../utils/app-error.js";

export const settingsService = {
  async get(userId: string) {
    const settings = await prisma.systemSettings.findUnique({
      where: { userId },
    });

    if (!settings) {
      throw new AppError(404, "System settings not configured");
    }

    return settings;
  },

  upsert(userId: string, input: SettingsUpsertInput) {
    return prisma.systemSettings.upsert({
      where: { userId },
      create: {
        userId,
        ...input,
      },
      update: input,
    });
  },
};
