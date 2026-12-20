import type { NextFunction, Request, Response } from "express";
import type { DocumentCreateInput } from "../schemas/document.schema.js";
import { documentService } from "../services/document.service.js";
import { getAuthUserId } from "../utils/auth.js";

export const documentController = {
  async create(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = getAuthUserId(request);
      const document = await documentService.create(
        request.body as DocumentCreateInput,
        userId,
      );
      response.status(201).json(document);
    } catch (error) {
      next(error);
    }
  },
};
