import type { NextFunction, Request, Response } from "express";
import type {
  CompanyCreateInput,
  CompanyUpdateInput,
} from "../schemas/company.schema.js";
import { companyService } from "../services/company.service.js";
import { getAuthUserId } from "../utils/auth.js";
import { getStringParam } from "../utils/request.js";

export const companyController = {
  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const company = await companyService.create(
        request.body as CompanyCreateInput,
        userId,
      );
      response.status(201).json(company);
    } catch (error) {
      next(error);
    }
  },

  async findByStudentId(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const studentId = getStringParam(request, "studentId");
      const userId = getAuthUserId(request);
      const company = await companyService.findByStudentId(
        studentId,
        userId,
      );
      response.status(200).json(company);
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
      const studentId = getStringParam(request, "studentId");
      const userId = getAuthUserId(request);
      const company = await companyService.update(
        studentId,
        userId,
        request.body as CompanyUpdateInput,
      );
      response.status(200).json(company);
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
      const studentId = getStringParam(request, "studentId");
      const userId = getAuthUserId(request);
      await companyService.delete(studentId, userId);
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
