import type { NextFunction, Request, Response } from "express";
import type {
  AttendanceCreateInput,
  AttendanceImportInput,
  AttendanceQuickActionInput,
  AttendanceQueryInput,
  AttendanceUpdateInput,
} from "../schemas/attendance.schema.js";
import { attendanceService } from "../services/attendance.service.js";
import { getAuthUserId } from "../utils/auth.js";
import { getStringParam } from "../utils/request.js";

export const attendanceController = {
  async importOcr(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const attendance = await attendanceService.importOcr(
        request.body as AttendanceImportInput,
        userId,
      );
      response.status(201).json(attendance);
    } catch (error) {
      next(error);
    }
  },

  async quickAction(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const result = await attendanceService.quickAction(
        request.body as AttendanceQuickActionInput,
        userId,
      );
      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const attendance = await attendanceService.create(
        request.body as AttendanceCreateInput,
        userId,
      );
      response.status(201).json(attendance);
    } catch (error) {
      next(error);
    }
  },

  async findMany(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const attendance = await attendanceService.findMany(
        request.query as AttendanceQueryInput,
        userId,
      );
      response.status(200).json(attendance);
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
      const userId = getAuthUserId(request);
      const attendance = await attendanceService.findById(id, userId);
      response.status(200).json(attendance);
    } catch (error) {
      next(error);
    }
  },

  async update(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = getStringParam(request, "id");
      const userId = getAuthUserId(request);
      const attendance = await attendanceService.update(
        id,
        userId,
        request.body as AttendanceUpdateInput,
      );
      response.status(200).json(attendance);
    } catch (error) {
      next(error);
    }
  },

  async delete(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = getStringParam(request, "id");
      const userId = getAuthUserId(request);
      await attendanceService.delete(id, userId);
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
