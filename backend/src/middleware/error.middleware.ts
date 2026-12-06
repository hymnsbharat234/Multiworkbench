import type { Request, Response, NextFunction } from "express";

import multer from "multer";
import { ZodError } from "zod";
import { ApiError } from "../utils/api-error.js";

export function notFoundMiddleware(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ApiError) {
    res.status(error.status).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("API Error:", error);

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  if (error instanceof multer.MulterError) {
    const status =
      error.code === "LIMIT_FILE_SIZE" || error.code === "LIMIT_FILE_COUNT"
        ? 413
        : 400;

    res.status(status).json({
      success: false,
      message: error.message,
      code: error.code,
    });
    return;
  }

  const message =
    error instanceof Error ? error.message : "Internal server error";

  if (
    message.includes("Unsupported file") ||
    message.includes("signature does not match")
  ) {
    res.status(400).json({
      success: false,
      message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
