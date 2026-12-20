import { prisma } from "../lib/prisma.js";

export const databaseService = {
  async checkConnection(): Promise<void> {
    await prisma.$queryRaw`SELECT 1`;
  },
};
