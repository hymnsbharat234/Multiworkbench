import type { Request, Response, NextFunction } from "express";

import {
  uploadDocuments,
  getDocuments,
  deleteDocument,
  getDocumentById,
} from "../services/document.service.js";

import {
  documentIdSchema,
  documentListQuerySchema,
} from "../validators/document.validator.js";

export async function uploadDocumentsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const files = req.files as Express.Multer.File[] | undefined;

    if (!files || files.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please upload at least one document.",
      });
      return;
    }

    const results = await uploadDocuments(files);

    const successful = results.filter((item) => item.status === "processed");

    res.status(201).json({
      success: true,
      message: "Document upload completed",
      data: {
        documents: results,
        total: results.length,
        successful: successful.length,
        failed: results.length - successful.length,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = documentListQuerySchema.parse(req.query);

    const result = await getDocuments(query.page, query.limit, query.status);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteDocumentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = documentIdSchema.parse(req.params);

    const result = await deleteDocument(params.documentId);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = documentIdSchema.parse(req.params);

    const document = await getDocumentById(params.documentId);

    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    next(error);
  }
}
