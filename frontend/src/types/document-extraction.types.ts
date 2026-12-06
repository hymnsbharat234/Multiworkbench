import type {
  FindingCategory,
  FindingSeverity,
  EvidenceType,
} from "./analysis.types";

export type DocumentExtractionStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export interface DocumentExtractionEvidence {
  documentId: string;
  filename: string;
  quote: string;
  pageNumber?: number;
  startOffset?: number;
  endOffset?: number;
}

export interface DocumentExtractionFinding {
  category: FindingCategory;
  title: string;
  detail: string;
  severity: FindingSeverity;
  evidenceType?: EvidenceType;
  sources: DocumentExtractionEvidence[];
}

export interface DocumentExtraction {
  _id: string;
  documentId: string;
  filename: string;
  summary: string;
  findings: DocumentExtractionFinding[];
  status: DocumentExtractionStatus;
  mode: "mock" | "openai";
  errorMessage?: string;
  extractedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentExtractionApiResponse {
  success: boolean;
  message?: string;
  data: DocumentExtraction;
}

export interface ExtractDocumentPayload {
  instruction?: string;
  forceRefresh?: boolean;
}
