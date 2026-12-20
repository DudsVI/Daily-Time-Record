import "dotenv/config";
import { z } from "zod";
import { prisma } from "../src/lib/prisma.js";

const APP_CONFIG_ID = "00000000-0000-0000-0000-000000000002";

const envSchema = z.object({
  AUTH_USER_ID: z.uuid(),
});

const env = envSchema.parse(process.env);

async function setupSingleUser(): Promise<void> {
  const authUser = await prisma.$queryRawUnsafe<
    Array<{ email: string }>
  >(
    `SELECT email FROM auth.users WHERE id = $1`,
    env.AUTH_USER_ID,
  );

  if (authUser.length !== 1 || !authUser[0].email) {
    throw new Error(
      "The AUTH_USER_ID does not match an existing Supabase Auth user",
    );
  }

  await prisma.$transaction(async (transaction) => {
    const appConfig = await transaction.appConfig.findUnique({
      where: { id: APP_CONFIG_ID },
    });

    if (!appConfig) {
      throw new Error("Application configuration is missing");
    }

    if (appConfig.setupComplete) {
      throw new Error("Single-user setup has already been completed");
    }

    if (appConfig.maxUsers !== 1) {
      throw new Error("Application configuration is not in single-user mode");
    }

    const appUserCount = await transaction.appUser.count();

    if (appUserCount !== 0) {
      throw new Error("An authorized application user already exists");
    }

    const studentCount = await transaction.student.count();

    if (studentCount > 1) {
      throw new Error(
        "Single-user setup cannot assign more than one existing student",
      );
    }

    await transaction.appUser.create({
      data: {
        id: env.AUTH_USER_ID,
        email: authUser[0].email,
      },
    });

    await transaction.student.updateMany({
      where: { userId: null },
      data: { userId: env.AUTH_USER_ID },
    });
    await transaction.company.updateMany({
      where: { userId: null },
      data: { userId: env.AUTH_USER_ID },
    });
    await transaction.attendance.updateMany({
      where: { userId: null },
      data: { userId: env.AUTH_USER_ID },
    });
    await transaction.breakRecord.updateMany({
      where: { userId: null },
      data: { userId: env.AUTH_USER_ID },
    });
    await transaction.dtrReport.updateMany({
      where: { userId: null },
      data: { userId: env.AUTH_USER_ID },
    });
    await transaction.systemSettings.updateMany({
      where: { userId: null },
      data: { userId: env.AUTH_USER_ID },
    });

    await transaction.appConfig.update({
      where: { id: APP_CONFIG_ID },
      data: { setupComplete: true },
    });
  });

  console.log("Single-user setup completed");
}

setupSingleUser()
  .catch((error: unknown) => {
    console.error("Single-user setup failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
