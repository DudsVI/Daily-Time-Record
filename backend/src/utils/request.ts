import type { Request } from "express";
import { AppError } from "./app-error.js";

export function getStringParam(request: Request, name: string): string {
  const value = request.params[name];

  if (typeof value !== "string") {
    throw new AppError(400, `Invalid ${name} parameter`);
  }

  return value;
}
