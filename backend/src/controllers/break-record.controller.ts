import type { NextFunction, Request, Response } from "express";
import type {
  BreakCreateInput,
  BreakUpdateInput,
} from "../schemas/break-record.schema.js";
import { breakRecordService } from "../services/break-record.service.js";
import { getAuthUserId } from "../utils/auth.js";
import { getStringParam } from "../utils/request.js";

export const breakRecordController = {
  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const attendanceId = getStringParam(request, "attendanceId");
      const userId = getAuthUserId(request);
      const breakRecord = await breakRecordService.create(
        attendanceId,
        userId,
        request.body as BreakCreateInput,
      );
      response.status(201).json(breakRecord);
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
      const attendanceId = getStringParam(request, "attendanceId");
      const userId = getAuthUserId(request);
      const breakRecords = await breakRecordService.findMany(
        attendanceId,
        userId,
      );
      response.status(200).json(breakRecords);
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
      const breakRecord = await breakRecordService.update(
        id,
        userId,
        request.body as BreakUpdateInput,
      );
      response.status(200).json(breakRecord);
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
      await breakRecordService.delete(id, userId);
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
