import { Router } from "express";
import { companyController } from "../controllers/company.controller.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  companyCreateSchema,
  companyStudentIdSchema,
  companyUpdateSchema,
} from "../schemas/company.schema.js";

export const companyRouter = Router();

companyRouter.post(
  "/",
  validateBody(companyCreateSchema),
  companyController.create,
);
companyRouter.get(
  "/:studentId",
  validateParams(companyStudentIdSchema),
  companyController.findByStudentId,
);
companyRouter.patch(
  "/:studentId",
  validateParams(companyStudentIdSchema),
  validateBody(companyUpdateSchema),
  companyController.update,
);
companyRouter.delete(
  "/:studentId",
  validateParams(companyStudentIdSchema),
  companyController.delete,
);
