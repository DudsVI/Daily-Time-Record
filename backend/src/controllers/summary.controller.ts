import type { NextFunction, Request, Response } from "express";
import {
  monthlyQuerySchema,
  weeklyQuerySchema,
} from "../schemas/summary.schema.js";
import { summaryService } from "../services/summary.service.js";
import { getStringParam } from "../utils/request.js";

export const summaryController = {
  async weekly(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const studentId = getStringParam(request, "studentId");
      const summary = await summaryService.weekly(
        studentId,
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
      const summary = await summaryService.monthly(
        studentId,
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
      const summary = await summaryService.overall(studentId);
      response.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  },
};
