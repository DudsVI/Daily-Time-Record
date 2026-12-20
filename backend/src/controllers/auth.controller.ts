import type { NextFunction, Request, Response } from "express";
import { appUserService } from "../services/app-user.service.js";
import { AppError } from "../utils/app-error.js";

export const authController = {
  async me(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      if (!request.auth) {
        throw new AppError(401, "Authentication required");
      }

      const appUser = await appUserService.getCurrent(request.auth.userId);
      response.status(200).json(appUser);
    } catch (error) {
      next(error);
    }
  },
};
