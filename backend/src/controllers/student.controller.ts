import type { NextFunction, Request, Response } from "express";
import type {
  StudentCreateInput,
  StudentUpdateInput,
} from "../schemas/student.schema.js";
import { studentService } from "../services/student.service.js";
import { getStringParam } from "../utils/request.js";

export const studentController = {
  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const student = await studentService.create(
        request.body as StudentCreateInput,
      );
      response.status(201).json(student);
    } catch (error) {
      next(error);
    }
  },

  async findMany(
    _request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const students = await studentService.findMany();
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
      const student = await studentService.findById(id);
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
      const student = await studentService.update(
        id,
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
      await studentService.delete(id);
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
