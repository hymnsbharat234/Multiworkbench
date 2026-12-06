import { Router } from "express";

import {
  uploadDocumentsController,
  getDocumentsController,
  deleteDocumentController,
} from "../controllers/document.controller.js";

import { uploadMiddleware } from "../middleware/upload.middleware.js";

const router = Router();

// Upload multiple documents
router.post(
  "/upload",
  uploadMiddleware.array("documents"),
  uploadDocumentsController,
);

// Get all documents
router.get("/", getDocumentsController);

// Delete a document
router.delete("/:documentId", deleteDocumentController);

export default router;
