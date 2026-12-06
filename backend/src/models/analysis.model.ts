import mongoose, { Schema, Document, Types } from "mongoose";

const evidenceSchema = new Schema(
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

const findingSchema = new Schema(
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
      required: true,
    },
    sources: {
      type: [evidenceSchema],
      default: [],
    },
  },
  { _id: false },
);

export interface IEvidence {
  documentId: Types.ObjectId;
  filename: string;
  quote: string;
  pageNumber?: number;
  startOffset?: number;
  endOffset?: number;
}

export interface IFinding {
  category:
    | "comparison"
    | "discrepancy"
    | "missing_information"
    | "fact"
    | "summary";
  title: string;
  detail: string;
  severity: "low" | "medium" | "high";
  evidenceType: "extracted_fact" | "ai_interpretation";
  sources: IEvidence[];
}

export interface IAnalysis extends Document {
  instruction: string;
  documentIds: Types.ObjectId[];
  summary: string;
  findings: IFinding[];
  mode: "mock" | "openai";
  createdAt: Date;
  updatedAt: Date;
}

const analysisSchema = new Schema<IAnalysis>(
  {
    instruction: {
      type: String,
      required: true,
      trim: true,
    },
    documentIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Document",
        required: true,
      },
    ],
    summary: {
      type: String,
      required: true,
    },
    findings: {
      type: [findingSchema],
      default: [],
    },
    mode: {
      type: String,
      enum: ["mock", "openai"],
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

analysisSchema.index({ createdAt: -1 });

export const AnalysisModel = mongoose.model<IAnalysis>(
  "Analysis",
  analysisSchema,
);
