import type { AnalysisResult, Finding } from "../types/analysis.types.js";

import {
  createContextBatches,
  type ContextDocument,
  type BatchedChunk,
} from "../services/context-batching.service.js";

import { synthesizeCrossDocumentFindings } from "./cross-document-synthesis.service.js";
import { detectMissingInformation } from "./missing-information.service.js";
import { extractDocumentFacts } from "./document-fact-extraction.service.js";
import { extractTableFacts } from "./table-extraction.service.js";

export interface BatchAnalysisOutput {
  summary: string;
  findings: Finding[];
  mode: "mock" | "openai";
}

export type BatchAnalyzer = (
  documents: ContextDocument[],
  instruction: string,
) => Promise<BatchAnalysisOutput>;

export interface BatchAnalysisOptions {
  maxBatchChars?: number;
}

// --------------------------------------------------
// Group chunks by their original document
// --------------------------------------------------

function groupBatchChunks(chunks: BatchedChunk[]): ContextDocument[] {
  const documents = new Map<string, ContextDocument>();

  for (const chunk of chunks) {
    let document = documents.get(chunk.documentId);

    if (!document) {
      document = {
        documentId: chunk.documentId,
        filename: chunk.filename,
        chunks: [],
      };

      documents.set(chunk.documentId, document);
    }

    document.chunks.push({
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
      startOffset: chunk.startOffset,
      endOffset: chunk.endOffset,
    });
  }

  return Array.from(documents.values());
}

// --------------------------------------------------
// Generate a unique finding key
// --------------------------------------------------

function createFindingKey(finding: Finding): string {
  const sourceKey = finding.sources
    .map(
      (source) =>
        `${source.documentId}:${source.startOffset ?? ""}:${source.quote}`,
    )
    .sort()
    .join("|");

  return [finding.category, finding.title.trim().toLowerCase(), sourceKey].join(
    "::",
  );
}

// --------------------------------------------------
// Remove duplicate findings
// --------------------------------------------------

function combineFindings(findings: Finding[]): Finding[] {
  const uniqueFindings = new Map<string, Finding>();

  for (const finding of findings) {
    const key = createFindingKey(finding);

    if (!uniqueFindings.has(key)) {
      uniqueFindings.set(key, finding);
    }
  }

  return Array.from(uniqueFindings.values());
}

// --------------------------------------------------
// Main Batch Analysis Orchestrator
// --------------------------------------------------

export async function analyzeInBatches(
  documents: ContextDocument[],
  instruction: string,
  analyzeBatch: BatchAnalyzer,
  options: BatchAnalysisOptions = {},
): Promise<AnalysisResult> {
  if (documents.length === 0) {
    throw new Error("At least one document is required for analysis.");
  }

  if (!instruction.trim()) {
    throw new Error("Analysis instruction is required.");
  }

  // Create manageable batches while preserving source offsets.
  const batches = createContextBatches(documents, options.maxBatchChars);

  if (batches.length === 0) {
    throw new Error("No readable document content was available.");
  }

  const summaries: string[] = [];
  const allFindings: Finding[] = [];

  let mode: "mock" | "openai" = "mock";

  // ------------------------------------------------
  // Stage 1: AI analysis of individual batches
  // ------------------------------------------------

  for (const batch of batches) {
    const batchDocuments = groupBatchChunks(batch.chunks);

    const batchInstruction = [
      instruction,
      "",
      `This is batch ${batch.batchIndex + 1} of ${batch.totalBatches}.`,
      "Analyse only the content provided in this batch.",
      "Do not assume that documents or information outside this batch are absent.",
      "Preserve exact source quotes and original document references.",
      "Do not invent facts or citations.",
      "Distinguish extracted facts from AI interpretations.",
    ].join("\n");

    const result = await analyzeBatch(batchDocuments, batchInstruction);

    if (result.summary.trim()) {
      summaries.push(`Batch ${batch.batchIndex + 1}: ${result.summary.trim()}`);
    }

    allFindings.push(...result.findings);

    mode = result.mode;
  }

  // ------------------------------------------------
  // Stage 2: Combine AI findings
  // ------------------------------------------------

  const batchFindings = combineFindings(allFindings);

  // ------------------------------------------------
  // Stage 3: Deterministic key-value extraction
  // ------------------------------------------------

  const deterministicFacts = extractDocumentFacts(documents);

  // ------------------------------------------------
  // Stage 4: Financial and table extraction
  // ------------------------------------------------

  const tableFacts = extractTableFacts(documents);

  const findingsWithExtractedFacts = combineFindings([
    ...batchFindings,
    ...deterministicFacts,
    ...tableFacts,
  ]);

  // ------------------------------------------------
  // Stage 5: Cross-document comparison
  // ------------------------------------------------

  const crossDocumentFindings = synthesizeCrossDocumentFindings(
    findingsWithExtractedFacts,
  );

  // ------------------------------------------------
  // Stage 6: Missing information detection
  // ------------------------------------------------

  const missingInformationFindings = detectMissingInformation(documents);

  // ------------------------------------------------
  // Stage 7: Final findings
  // ------------------------------------------------

  const findings = combineFindings([
    ...findingsWithExtractedFacts,
    ...crossDocumentFindings,
    ...missingInformationFindings,
  ]);

  // ------------------------------------------------
  // Stage 8: Final analysis result
  // ------------------------------------------------

  return {
    instruction,
    summary:
      summaries.length > 0
        ? summaries.join("\n\n")
        : "The documents were processed, but no summary was generated.",
    findings,
    generatedAt: new Date(),
    mode,
  };
}
