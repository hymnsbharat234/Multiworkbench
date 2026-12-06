import mongoose, { Schema, type Model } from "mongoose";
import type { EvidenceType, FindingCategory, FindingSeverity } from "../types/analysis.types.js";

const extractionEvidenceSchema = new Schema(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    quote: {
      type: String,
      required: true,
    },
    pageNumber: {
      type: Number,
    },
    startOffset: {
      type: Number,
    },
    endOffset: {
      type: Number,
    },
  },
  { _id: false },
);

const extractionFindingSchema = new Schema(
  {
    category: {
      type: String,
      enum: [
        "comparison",
        "discrepancy",
        "missing_information",
        "fact",
        "summary",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    detail: {
      type: String,
      required: true,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      required: true,
    },
    evidenceType: {
      type: String,
      enum: ["extracted_fact", "ai_interpretation"],
      default: "ai_interpretation",
    },
    sources: {
      type: [extractionEvidenceSchema],
      default: [],
    },
  },
  { _id: false },
);

const documentExtractionSchema = new Schema(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      unique: true,
      index: true,
    },
    filename: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      default: "",
    },
    findings: {
      type: [extractionFindingSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
      index: true,
    },
    mode: {
      type: String,
      enum: ["mock", "openai"],
      default: "mock",
    },
    errorMessage: {
      type: String,
      default: null,
    },
    extractedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

documentExtractionSchema.index({ updatedAt: -1 });

export interface IDocumentExtraction extends mongoose.Document {
  documentId: mongoose.Types.ObjectId;
  filename: string;
  summary: string;
  findings: Array<{
    category: FindingCategory;
    title: string;
    detail: string;
    severity: FindingSeverity;
    evidenceType: EvidenceType;
    sources: Array<{
      documentId: mongoose.Types.ObjectId;
      filename: string;
      quote: string;
      pageNumber?: number;
      startOffset?: number;
      endOffset?: number;
    }>;
  }>;
  status: "pending" | "processing" | "completed" | "failed";
  mode: "mock" | "openai";
  errorMessage?: string | null;
  extractedAt?: Date | null;
}

export const DocumentExtractionModel: Model<IDocumentExtraction> =
  mongoose.models.DocumentExtraction ||
  mongoose.model<IDocumentExtraction>(
    "DocumentExtraction",
    documentExtractionSchema,
  );
