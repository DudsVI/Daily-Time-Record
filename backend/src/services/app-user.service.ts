import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";

export const appUserService = {
  async getCurrent(userId: string) {
    const appUser = await prisma.appUser.findUnique({
      where: { id: userId },
      include: {
        student: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!appUser) {
      throw new AppError(403, "This account is not authorized");
    }

    return {
      id: appUser.id,
      email: appUser.email,
      displayName: appUser.displayName,
      isActive: appUser.isActive,
      studentId: appUser.student?.id ?? null,
    };
  },
};
