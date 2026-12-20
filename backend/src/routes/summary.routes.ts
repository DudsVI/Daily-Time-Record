import { Router } from "express";
import { summaryController } from "../controllers/summary.controller.js";
import {
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import {
  monthlyQuerySchema,
  summaryStudentIdSchema,
  weeklyQuerySchema,
} from "../schemas/summary.schema.js";

export const summaryRouter = Router();

summaryRouter.get(
  "/students/:studentId/summaries/weekly",
  validateParams(summaryStudentIdSchema),
  validateQuery(weeklyQuerySchema),
  summaryController.weekly,
);
summaryRouter.get(
  "/students/:studentId/summaries/monthly",
  validateParams(summaryStudentIdSchema),
  validateQuery(monthlyQuerySchema),
  summaryController.monthly,
);
summaryRouter.get(
  "/students/:studentId/summaries/overall",
  validateParams(summaryStudentIdSchema),
  summaryController.overall,
);
