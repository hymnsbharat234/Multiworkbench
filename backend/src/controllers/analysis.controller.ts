import type { Request, Response, NextFunction } from "express";

import {
  createAnalysis,
  getAnalysisById,
  getAnalyses,
  deleteAnalysis,
} from "../services/analysis.service.js";

import {
  createAnalysisSchema,
  analysisIdSchema,
  analysisListQuerySchema,
} from "../validators/analysis.validator.js";
import { AnalysisModel } from "../models/analysis.model.js";
import {
  createAnalysisCsv,
  createAnalysisJson,
} from "../utils/export.utils.js";

export async function createAnalysisController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = createAnalysisSchema.parse(req.body);

    const result = await createAnalysis(input);

    res.status(201).json({
      success: true,
      message: "Document analysis completed successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAnalysisController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = analysisIdSchema.parse(req.params);

    const result = await getAnalysisById(params.analysisId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAnalysesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = analysisListQuerySchema.parse(req.query);

    const result = await getAnalyses(query.page, query.limit);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAnalysisController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = analysisIdSchema.parse(req.params);

    const result = await deleteAnalysis(params.analysisId);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function exportAnalysisController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = analysisIdSchema.parse(req.params);
    const format = req.query.format === "csv" ? "csv" : "json";

    const analysis = await AnalysisModel.findById(params.analysisId)
      .populate("documentIds", "originalName mimeType status")
      .lean();

    if (!analysis) {
      res.status(404).json({
        success: false,
        message: "Analysis not found",
      });
      return;
    }

    const exportData = {
      id: analysis._id.toString(),
      instruction: analysis.instruction,
      summary: analysis.summary,
      mode: analysis.mode,
      createdAt: analysis.createdAt,
      findings: analysis.findings.map((finding) => ({
        category: finding.category,
        title: finding.title,
        detail: finding.detail,
        severity: finding.severity,
        evidenceType: finding.evidenceType,
        sources: finding.sources.map((source) => ({
          filename: source.filename,
          quote: source.quote,
        })),
      })),
    };

    if (format === "csv") {
      const csv = createAnalysisCsv(exportData);

      res
        .status(200)
        .setHeader("Content-Type", "text/csv; charset=utf-8")
        .setHeader(
          "Content-Disposition",
          `attachment; filename="analysis-${analysis._id}.csv"`,
        )
        .send(csv);

      return;
    }

    const json = createAnalysisJson(exportData);

    res
      .status(200)
      .setHeader("Content-Type", "application/json; charset=utf-8")
      .setHeader(
        "Content-Disposition",
        `attachment; filename="analysis-${analysis._id}.json"`,
      )
      .send(json);
  } catch (error) {
    next(error);
  }
}
