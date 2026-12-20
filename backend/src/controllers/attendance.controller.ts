import type { NextFunction, Request, Response } from "express";
import type {
  AttendanceCreateInput,
  AttendanceQueryInput,
  AttendanceUpdateInput,
} from "../schemas/attendance.schema.js";
import { attendanceService } from "../services/attendance.service.js";
import { getStringParam } from "../utils/request.js";

export const attendanceController = {
  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const attendance = await attendanceService.create(
        request.body as AttendanceCreateInput,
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
      const attendance = await attendanceService.findMany(
        request.query as AttendanceQueryInput,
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
      const attendance = await attendanceService.findById(id);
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
      const attendance = await attendanceService.update(
        id,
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
      await attendanceService.delete(id);
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
