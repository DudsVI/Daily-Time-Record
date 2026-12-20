import type { Request } from "express";
import { AppError } from "./app-error.js";

export function getAuthUserId(request: Request): string {
  if (!request.auth) {
    throw new AppError(401, "Authentication required");
  }

  return request.auth.userId;
}
