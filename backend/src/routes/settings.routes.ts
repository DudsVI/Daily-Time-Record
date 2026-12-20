import { Router } from "express";
import { settingsController } from "../controllers/settings.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { settingsUpsertSchema } from "../schemas/settings.schema.js";

export const settingsRouter = Router();

settingsRouter.get("/", settingsController.get);
settingsRouter.put(
  "/",
  validateBody(settingsUpsertSchema),
  settingsController.upsert,
);
