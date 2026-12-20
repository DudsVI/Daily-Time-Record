import { Router } from "express";
import { reportController } from "../controllers/report.controller.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";
import {
  reportGenerateSchema,
  reportIdSchema,
  reportQuerySchema,
} from "../schemas/report.schema.js";

export const reportRouter = Router();

reportRouter.post(
  "/generate",
  validateBody(reportGenerateSchema),
  reportController.generate,
);
reportRouter.get(
  "/",
  validateQuery(reportQuerySchema),
  reportController.findHistory,
);
reportRouter.get(
  "/:id",
  validateParams(reportIdSchema),
  reportController.findById,
);
