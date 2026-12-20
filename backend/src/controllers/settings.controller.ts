import type { NextFunction, Request, Response } from "express";
import type { SettingsUpsertInput } from "../schemas/settings.schema.js";
import { settingsService } from "../services/settings.service.js";

export const settingsController = {
  async get(
    _request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const settings = await settingsService.get();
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
      const settings = await settingsService.upsert(
        request.body as SettingsUpsertInput,
      );
      response.status(200).json(settings);
    } catch (error) {
      next(error);
    }
  },
};
