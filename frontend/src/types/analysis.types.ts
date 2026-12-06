export type FindingCategory =
  | "comparison"
  | "discrepancy"
  | "missing_information"
  | "fact"
  | "summary";

export type FindingSeverity = "low" | "medium" | "high";

export type EvidenceType = "extracted_fact" | "ai_interpretation";

export interface AnalysisEvidence {
  documentId: string;
  filename: string;
  quote: string;
  pageNumber?: number;
  startOffset?: number;
  endOffset?: number;
}

export interface AnalysisFinding {
  category: FindingCategory;
  title: string;
  detail: string;
  severity: FindingSeverity;
  evidenceType?: EvidenceType;
  sources: AnalysisEvidence[];
}

export interface AnalysisResult {
  id: string;
  instruction: string;
  summary: string;
  findings: AnalysisFinding[];
  generatedAt: string;
  mode: "mock" | "openai";
}

export interface CreateAnalysisInput {
  documentIds: string[];
  instruction: string;
}
