import { Router } from "express";

import {
  createAnalysisController,
  getAnalysisController,
  getAnalysesController,
  deleteAnalysisController,
  exportAnalysisController,
} from "../controllers/analysis.controller.js";

const router = Router();

// Create a new analysis
router.post("/", createAnalysisController);

// Get all analyses
router.get("/", getAnalysesController);

// Get one analysis by ID
router.get("/:analysisId", getAnalysisController);

// Delete an analysis
router.delete("/:analysisId", deleteAnalysisController);

router.get("/:analysisId/export", exportAnalysisController);

export default router;
