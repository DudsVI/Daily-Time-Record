import type { NextFunction, Request, Response } from "express";
import { databaseService } from "../services/database.service.js";

export const healthController = {
  async check(
    _request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await databaseService.checkConnection();
      response.status(200).json({
        status: "ok",
        database: "connected",
      });
    } catch (error) {
      next(error);
    }
  },
};
