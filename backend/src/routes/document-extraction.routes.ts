import { Router } from "express";

import {
  extractDocumentController,
  getDocumentExtractionController,
} from "../controllers/document-extraction.controller.js";

const router = Router();

// POST /api/document-extractions/:documentId/extract
router.post("/:documentId/extract", extractDocumentController);

// GET /api/document-extractions/:documentId
router.get("/:documentId", getDocumentExtractionController);

export default router;
