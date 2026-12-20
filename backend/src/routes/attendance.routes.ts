import { Router } from "express";
import { attendanceController } from "../controllers/attendance.controller.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import {
  attendanceCreateSchema,
  attendanceIdSchema,
  attendanceImportSchema,
  attendanceQuickActionSchema,
  attendanceQuerySchema,
  attendanceUpdateSchema,
} from "../schemas/attendance.schema.js";

export const attendanceRouter = Router();

attendanceRouter.post(
  "/import",
  validateBody(attendanceImportSchema),
  attendanceController.importOcr,
);
attendanceRouter.post(
  "/quick-action",
  validateBody(attendanceQuickActionSchema),
  attendanceController.quickAction,
);
attendanceRouter.post(
  "/",
  validateBody(attendanceCreateSchema),
  attendanceController.create,
);
attendanceRouter.get(
  "/",
  validateQuery(attendanceQuerySchema),
  attendanceController.findMany,
);
attendanceRouter.get(
  "/:id",
  validateParams(attendanceIdSchema),
  attendanceController.findById,
);
attendanceRouter.patch(
  "/:id",
  validateParams(attendanceIdSchema),
  validateBody(attendanceUpdateSchema),
  attendanceController.update,
);
attendanceRouter.delete(
  "/:id",
  validateParams(attendanceIdSchema),
  attendanceController.delete,
);
