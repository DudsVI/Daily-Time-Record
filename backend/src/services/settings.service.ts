import { prisma } from "../lib/prisma.js";
import type { SettingsUpsertInput } from "../schemas/settings.schema.js";
import { AppError } from "../utils/app-error.js";

const SINGLETON_ID = "00000000-0000-0000-0000-000000000001";

export const settingsService = {
  async get() {
    const settings = await prisma.systemSettings.findUnique({
      where: { id: SINGLETON_ID },
    });

    if (!settings) {
      throw new AppError(404, "System settings not configured");
    }

    return settings;
  },

  upsert(input: SettingsUpsertInput) {
    return prisma.systemSettings.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        ...input,
      },
      update: input,
    });
  },
};
