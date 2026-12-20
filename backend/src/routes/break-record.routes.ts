import { Router } from "express";
import { breakRecordController } from "../controllers/break-record.controller.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  attendanceIdSchema,
  breakCreateSchema,
  breakIdSchema,
  breakUpdateSchema,
} from "../schemas/break-record.schema.js";

export const breakRecordRouter = Router();

breakRecordRouter.post(
  "/attendance/:attendanceId/breaks",
  validateParams(attendanceIdSchema),
  validateBody(breakCreateSchema),
  breakRecordController.create,
);
breakRecordRouter.get(
  "/attendance/:attendanceId/breaks",
  validateParams(attendanceIdSchema),
  breakRecordController.findMany,
);
breakRecordRouter.patch(
  "/breaks/:id",
  validateParams(breakIdSchema),
  validateBody(breakUpdateSchema),
  breakRecordController.update,
);
breakRecordRouter.delete(
  "/breaks/:id",
  validateParams(breakIdSchema),
  breakRecordController.delete,
);
