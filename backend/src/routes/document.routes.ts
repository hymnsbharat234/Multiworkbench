import { Router } from "express";

import {
  uploadDocumentsController,
  getDocumentsController,
  getDocumentController,
  deleteDocumentController,
} from "../controllers/document.controller.js";

import { uploadMiddleware } from "../middleware/upload.middleware.js";

const router = Router();

router.post(
  "/upload",
  uploadMiddleware.array("documents"),
  uploadDocumentsController,
);

router.get("/", getDocumentsController);

// Get one document and its extracted text
router.get("/:documentId", getDocumentController);

// Delete a document
router.delete("/:documentId", deleteDocumentController);

export default router;
