import type { Request, Response, NextFunction } from "express";

import {
  extractDocumentIndependently,
  getDocumentExtraction,
} from "../services/document-extraction.service.js";
import { documentIdSchema } from "../validators/document.validator.js";

interface ExtractionRequestBody {
  instruction?: string;
  forceRefresh?: boolean;
}

export async function extractDocumentController(
  req: Request<{ documentId: string }, unknown, ExtractionRequestBody>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { documentId } = documentIdSchema.parse(req.params);
    const { instruction, forceRefresh } = req.body ?? {};

    if (instruction !== undefined && typeof instruction !== "string") {
      res.status(400).json({
        success: false,
        message: "Instruction must be a string",
      });
      return;
    }

    if (forceRefresh !== undefined && typeof forceRefresh !== "boolean") {
      res.status(400).json({
        success: false,
        message: "forceRefresh must be a boolean",
      });
      return;
    }

    const extraction = await extractDocumentIndependently({
      documentId,
      instruction,
      forceRefresh,
    });

    res.status(200).json({
      success: true,
      message: "Document extracted successfully",
      data: extraction,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentExtractionController(
  req: Request<{ documentId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { documentId } = documentIdSchema.parse(req.params);
    const extraction = await getDocumentExtraction(documentId);

    if (!extraction) {
      res.status(404).json({
        success: false,
        message: "Document extraction not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: extraction,
    });
  } catch (error) {
    next(error);
  }
}
