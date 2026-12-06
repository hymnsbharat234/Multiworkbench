import type {
  Finding,
  EvidenceType,
  FindingSeverity,
} from "./analysis.types.js";

export type ExtractionStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export interface DocumentExtractionResult {
  documentId: string;
  filename: string;
  summary: string;
  findings: Finding[];
  status: ExtractionStatus;
  mode: "mock" | "openai";
  errorMessage?: string;
  extractedAt?: Date;
}

export interface DocumentExtractionResponse {
  id: string;
  documentId: string;
  filename: string;
  summary: string;
  findings: Array<{
    category: Finding["category"];
    title: string;
    detail: string;
    severity: FindingSeverity;
    evidenceType?: EvidenceType;
    sources: Finding["sources"];
  }>;
  status: ExtractionStatus;
  mode: "mock" | "openai";
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}
