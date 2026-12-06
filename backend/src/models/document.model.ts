import mongoose, { Schema, Document } from "mongoose";

const chunkSchema = new Schema(
  {
    chunkIndex: {
      type: Number,
      required: true,
    },

    text: {
      type: String,
      required: true,
    },

    startOffset: {
      type: Number,
      required: true,
    },

    endOffset: {
      type: Number,
      required: true,
    },
  },
  {
    _id: false,
  },
);

export interface IDocument extends Document {
  originalName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;

  extractedText: string;

  pageCount?: number;

  chunks: Array<{
    chunkIndex: number;
    text: string;
    startOffset: number;
    endOffset: number;
  }>;

  status: "uploaded" | "processing" | "processed" | "unreadable" | "failed";

  errorMessage?: string;

  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    storedName: {
      type: String,
      required: true,
      unique: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },

    extractedText: {
      type: String,
      default: "",
    },

    pageCount: {
      type: Number,
      default: null,
    },

    chunks: {
      type: [chunkSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["uploaded", "processing", "processed", "unreadable", "failed"],
      default: "uploaded",
    },

    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

documentSchema.index({
  createdAt: -1,
});

documentSchema.index({
  status: 1,
});

export const DocumentModel = mongoose.model<IDocument>(
  "Document",
  documentSchema,
);
