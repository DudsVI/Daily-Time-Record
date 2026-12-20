import { Router } from "express";
import { studentController } from "../controllers/student.controller.js";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware.js";
import {
  studentCreateSchema,
  studentIdSchema,
  studentUpdateSchema,
} from "../schemas/student.schema.js";

export const studentRouter = Router();

studentRouter.post("/", validateBody(studentCreateSchema), studentController.create);
studentRouter.get("/", studentController.findMany);
studentRouter.get(
  "/:id",
  validateParams(studentIdSchema),
  studentController.findById,
);
studentRouter.patch(
  "/:id",
  validateParams(studentIdSchema),
  validateBody(studentUpdateSchema),
  studentController.update,
);
studentRouter.delete(
  "/:id",
  validateParams(studentIdSchema),
  studentController.delete,
);
