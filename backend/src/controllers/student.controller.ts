import type { NextFunction, Request, Response } from "express";
import type {
  StudentCreateInput,
  StudentUpdateInput,
} from "../schemas/student.schema.js";
import { studentService } from "../services/student.service.js";
import { getAuthUserId } from "../utils/auth.js";
import { getStringParam } from "../utils/request.js";

export const studentController = {
  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const student = await studentService.create(
        request.body as StudentCreateInput,
        userId,
      );
      response.status(201).json(student);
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
      const students = await studentService.findMany(userId);
      response.status(200).json(students);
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
      const student = await studentService.findById(id, userId);
      response.status(200).json(student);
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
      const student = await studentService.update(
        id,
        userId,
        request.body as StudentUpdateInput,
      );
      response.status(200).json(student);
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
      await studentService.delete(id, userId);
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
