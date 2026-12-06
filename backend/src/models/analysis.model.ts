import mongoose, { Schema, Document } from "mongoose";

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
  {
    _id: false,
  },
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
      default: "low",
    },

    sources: {
      type: [evidenceSchema],
      default: [],
    },
  },
  {
    _id: false,
  },
);

export interface IAnalysis extends Document {
  instruction: string;

  documentIds: mongoose.Types.ObjectId[];

  summary: string;

  findings: Array<{
    category: string;
    title: string;
    detail: string;
    severity: string;
    sources: Array<{
      documentId: mongoose.Types.ObjectId;
      filename: string;
      quote: string;
      pageNumber?: number;
    }>;
  }>;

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
      maxlength: 4000,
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

analysisSchema.index({
  createdAt: -1,
});

export const AnalysisModel = mongoose.model<IAnalysis>(
  "Analysis",
  analysisSchema,
);
