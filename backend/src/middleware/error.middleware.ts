import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../utils/app-error.js";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  if (error instanceof ZodError) {
    response.status(400).json({
      error: "Validation failed",
      details: error.issues,
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: error.message,
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      response.status(409).json({
        error: "A record with this value already exists",
      });
      return;
    }

    if (error.code === "P2025") {
      response.status(404).json({
        error: "Record not found",
      });
      return;
    }

    if (error.code === "P2003") {
      response.status(404).json({
        error: "Related student not found",
      });
      return;
    }
  }

  console.error("Unhandled request error", error);
  response.status(500).json({
    error: "Internal server error",
  });
};
