import type { NextFunction, Request, Response } from "express";
import {
  reportQuerySchema,
  type ReportGenerateInput,
} from "../schemas/report.schema.js";
import { reportService } from "../services/report.service.js";
import { getStringParam } from "../utils/request.js";

export const reportController = {
  async generate(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const report = await reportService.generate(
        request.body as ReportGenerateInput,
      );
      response.status(201).json(report);
    } catch (error) {
      next(error);
    }
  },

  async findHistory(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { studentId } = reportQuerySchema.parse(request.query);
      const reports = await reportService.findHistory(studentId);
      response.status(200).json(reports);
    } catch (error) {
      next(error);
    }
  },

  async findById(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = getStringParam(request, "id");
      const report = await reportService.findById(id);
      response.status(200).json(report);
    } catch (error) {
      next(error);
    }
  },
};
