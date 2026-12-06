export type FindingCategory =
  | "comparison"
  | "discrepancy"
  | "missing_information"
  | "fact"
  | "summary";

export type FindingSeverity = "low" | "medium" | "high";

export type EvidenceType = "extracted_fact" | "ai_interpretation";

export interface Evidence {
  documentId: string;
  filename: string;
  quote: string;
  pageNumber?: number;
  startOffset?: number;
  endOffset?: number;
}

export interface Finding {
  category: FindingCategory;
  title: string;
  detail: string;
  severity: FindingSeverity;
  evidenceType?: EvidenceType;
  sources: Evidence[];
}

export interface AnalysisResult {
  instruction: string;
  summary: string;
  findings: Finding[];
  generatedAt: Date;
  mode: "mock" | "openai";
}
