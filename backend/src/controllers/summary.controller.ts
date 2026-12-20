import type { NextFunction, Request, Response } from "express";
import {
  monthlyQuerySchema,
  weeklyQuerySchema,
} from "../schemas/summary.schema.js";
import { summaryService } from "../services/summary.service.js";
import { getAuthUserId } from "../utils/auth.js";
import { getStringParam } from "../utils/request.js";

export const summaryController = {
  async weekly(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const studentId = getStringParam(request, "studentId");
      const userId = getAuthUserId(request);
      const summary = await summaryService.weekly(
        userId,
        weeklyQuerySchema.parse(request.query),
      );
      response.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  },

  async monthly(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const studentId = getStringParam(request, "studentId");
      const userId = getAuthUserId(request);
      const summary = await summaryService.monthly(
        userId,
        monthlyQuerySchema.parse(request.query),
      );
      response.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  },

  async overall(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const studentId = getStringParam(request, "studentId");
      const userId = getAuthUserId(request);
      const summary = await summaryService.overall(userId);
      response.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  },
};
