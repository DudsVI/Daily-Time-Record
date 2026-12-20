import type { NextFunction, Request, Response } from "express";
import type { SettingsUpsertInput } from "../schemas/settings.schema.js";
import { settingsService } from "../services/settings.service.js";
import { getAuthUserId } from "../utils/auth.js";

export const settingsController = {
  async get(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const settings = await settingsService.get(userId);
      response.status(200).json(settings);
    } catch (error) {
      next(error);
    }
  },

  async upsert(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const settings = await settingsService.upsert(
        userId,
        request.body as SettingsUpsertInput,
      );
      response.status(200).json(settings);
    } catch (error) {
      next(error);
    }
  },
};
