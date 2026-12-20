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
    const appUser = await prisma.appUser.findUnique({
      where: { id: verified.userId },
    });

    if (!appUser) {
      throw new AppError(403, "This account is not authorized");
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
