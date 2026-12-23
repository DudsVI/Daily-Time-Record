import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { authService } from "../services/auth.service.js";
import { AppError } from "../utils/app-error.js";

export async function authMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = request.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "Authentication required");
    }

    const accessToken = header.slice("Bearer ".length).trim();

    if (!accessToken) {
      throw new AppError(401, "Authentication required");
    }

    const verified = await authService.verifyAccessToken(accessToken);

    // Look up the existing app_users record first.
    let appUser = await prisma.appUser.findUnique({
      where: { id: verified.userId },
    });

    if (!appUser) {
      // No record for this Supabase UUID yet. This happens on first login after
      // switching to Google OAuth. Check whether the email is already taken by
      // a different UUID (e.g. a previous email/password account) before
      // provisioning, to avoid creating a duplicate identity.
      const emailConflict = await prisma.appUser.findUnique({
        where: { email: verified.email },
      });

      if (emailConflict) {
        // Same email, different UUID — this Google account maps to the same
        // person. Re-key the existing row to the Google UUID so all existing
        // attendance records, students, and reports are preserved.
        appUser = await prisma.appUser.update({
          where: { email: verified.email },
          data: { id: verified.userId },
        });
      } else {
        // Brand-new identity. Check whether the app_config user limit allows
        // another user before inserting.
        const config = await prisma.appConfig.findUnique({
          where: { id: "00000000-0000-0000-0000-000000000002" },
        });

        const currentCount = await prisma.appUser.count();

        if (config && currentCount >= config.maxUsers) {
          throw new AppError(403, "This account is not authorized");
        }

        appUser = await prisma.appUser.create({
          data: {
            id: verified.userId,
            email: verified.email,
          },
        });
      }
    }

    if (!appUser.isActive) {
      throw new AppError(403, "This account is inactive");
    }

    request.auth = verified;
    next();
  } catch (error) {
    next(error);
  }
}
