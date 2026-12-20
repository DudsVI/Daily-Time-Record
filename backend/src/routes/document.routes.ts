import { Router } from "express";
import { documentController } from "../controllers/document.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { documentCreateSchema } from "../schemas/document.schema.js";

export const documentRouter = Router();

documentRouter.post(
  "/",
  validateBody(documentCreateSchema),
  documentController.create,
);
