import mongoose from "mongoose";

import { DocumentModel } from "../models/document.model.js";
import { AnalysisModel } from "../models/analysis.model.js";

import { analyzeDocuments } from "../ai/ai.service.js";
import type { AnalysisDocument } from "../ai/mock-ai.service.js";

import { analyzeInBatches } from "../ai/batch-analysis.service.js";
import type { ContextDocument } from "./context-batching.service.js";

import { extractDocumentIndependently } from "./document-extraction.service.js";

import type { Finding } from "../types/analysis.types.js";

interface CreateAnalysisInput {
  instruction: string;
  documentIds: string[];
}

interface NormalizedFinding {
  category: Finding["category"];
  title: string;
  detail: string;
  severity: Finding["severity"];
  evidenceType: Finding["evidenceType"];
  sources: Array<{
    documentId: string;
    filename: string;
    quote: string;
    pageNumber?: number;
    startOffset?: number;
    endOffset?: number;
  }>;
}

function normalizeFindings(findings: NormalizedFinding[]): NormalizedFinding[] {
  const unique = new Map<string, NormalizedFinding>();

  for (const finding of findings) {
    const sourceKey = finding.sources
      .map(
        (source) =>
          `${source.documentId}:${source.startOffset ?? ""}:${source.quote}`,
      )
      .sort()
      .join("|");

    const key = [
      finding.category,
      finding.title.trim().toLowerCase(),
      sourceKey,
    ].join("::");

    if (!unique.has(key)) {
      unique.set(key, finding);
    }
  }

  return Array.from(unique.values());
}

function convertFindingsToMongo(findings: NormalizedFinding[]) {
  return findings.map((finding) => ({
    category: finding.category,
    title: finding.title,
    detail: finding.detail,
    severity: finding.severity,
    evidenceType: finding.evidenceType ?? "ai_interpretation",
    sources: finding.sources.map((source) => {
      if (!mongoose.Types.ObjectId.isValid(source.documentId)) {
        throw new Error(`Invalid evidence document ID: ${source.documentId}`);
      }

      return {
        documentId: new mongoose.Types.ObjectId(source.documentId),
        filename: source.filename,
        quote: source.quote,
        pageNumber: source.pageNumber,
        startOffset: source.startOffset,
        endOffset: source.endOffset,
      };
    }),
  }));
}

export async function createAnalysis(input: CreateAnalysisInput) {
  const instruction = input.instruction.trim();

  if (!instruction) {
    throw new Error("Analysis instruction is required");
  }

  if (instruction.length > 5000) {
    throw new Error("Analysis instruction cannot exceed 5000 characters");
  }

  if (!Array.isArray(input.documentIds) || input.documentIds.length === 0) {
    throw new Error("Select at least one document");
  }

  if (input.documentIds.length > 10) {
    throw new Error("You can analyse a maximum of 10 documents at a time");
  }

  const uniqueIds = [...new Set(input.documentIds)];

  if (uniqueIds.length !== input.documentIds.length) {
    throw new Error("Duplicate document IDs are not allowed");
  }

  const invalidIds = uniqueIds.filter(
    (id) => !mongoose.Types.ObjectId.isValid(id),
  );

  if (invalidIds.length > 0) {
    throw new Error("One or more document IDs are invalid");
  }

  const objectIds = uniqueIds.map((id) => new mongoose.Types.ObjectId(id));

  const storedDocuments = await DocumentModel.find({
    _id: { $in: objectIds },
    status: "processed",
  }).lean();

  if (storedDocuments.length !== uniqueIds.length) {
    throw new Error(
      "One or more selected documents do not exist or have not been processed successfully",
    );
  }

  // Preserve the selected document order.
  const documentsById = new Map(
    storedDocuments.map((document) => [document._id.toString(), document]),
  );

  const orderedDocuments = uniqueIds.map((id) => {
    const document = documentsById.get(id);

    if (!document) {
      throw new Error(`Selected document not found: ${id}`);
    }

    return document;
  });

  // Keep every document separate and preserve original chunk offsets.
  const documents: ContextDocument[] = orderedDocuments.map((document) => ({
    documentId: document._id.toString(),
    filename: document.originalName,
    chunks: (document.chunks ?? []).map((chunk) => ({
      chunkIndex: chunk.chunkIndex,
      startOffset: chunk.startOffset,
      endOffset: chunk.endOffset,
      text: chunk.text,
    })),
  }));

  const documentsWithoutContent = documents.filter(
    (document) => document.chunks.length === 0,
  );

  if (documentsWithoutContent.length > 0) {
    throw new Error(
      `No extracted text available for: ${documentsWithoutContent
        .map((document) => document.filename)
        .join(", ")}`,
    );
  }

  // STEP 1: Independently analyse every selected document.
  // Sequential processing helps avoid excessive concurrent AI requests.
  const individualExtractions = [];

  for (const document of documents) {
    const extraction = await extractDocumentIndependently({
      documentId: document.documentId,
      instruction: `
Independently analyse "${document.filename}".

Extract important facts, document details, names, addresses,
registration numbers, dates, financial information, obligations,
and key-value fields.

Provide a concise summary.

Do not compare this document with other documents.
Do not invent facts.
Preserve exact source quotations.
Distinguish extracted facts from AI interpretations.
`,
      forceRefresh: false,
    });

    if (extraction.status !== "completed") {
      throw new Error(`Independent extraction failed for ${document.filename}`);
    }

    individualExtractions.push(extraction);
  }

  // STEP 2: Run collective analysis across all selected documents.
  const collectiveResult = await analyzeInBatches(
    documents,
    instruction,
    async (batchDocuments, batchInstruction) => {
      const aiDocuments: AnalysisDocument[] = batchDocuments.map(
        (document) => ({
          documentId: document.documentId,
          filename: document.filename,
          chunks: document.chunks.map((chunk) => ({
            chunkIndex: chunk.chunkIndex,
            startOffset: chunk.startOffset,
            endOffset: chunk.endOffset,
            text: chunk.text,
          })),
        }),
      );

      const batchResult = await analyzeDocuments(batchInstruction, aiDocuments);

      return {
        summary: batchResult.summary,
        findings: batchResult.findings,
        mode: batchResult.mode,
      };
    },
    {
      maxBatchChars: Number(process.env.AI_MAX_BATCH_CHARS || 45000),
    },
  );

  // STEP 3: Convert individual extraction findings into the
  // same structure as collective analysis findings.
  const individualFindings: NormalizedFinding[] = individualExtractions.flatMap(
    (extraction) =>
      extraction.findings.map((finding) => ({
        category: finding.category,
        title: finding.title,
        detail: finding.detail,
        severity: finding.severity,
        evidenceType: finding.evidenceType,
        sources: finding.sources.map((source) => ({
          documentId: source.documentId.toString(),
          filename: source.filename,
          quote: source.quote,
          pageNumber: source.pageNumber,
          startOffset: source.startOffset,
          endOffset: source.endOffset,
        })),
      })),
  );

  // STEP 4: Convert collective findings.
  const collectiveFindings: NormalizedFinding[] = collectiveResult.findings.map(
    (finding) => ({
      category: finding.category,
      title: finding.title,
      detail: finding.detail,
      severity: finding.severity,
      evidenceType: finding.evidenceType,
      sources: finding.sources.map((source) => ({
        documentId: source.documentId,
        filename: source.filename,
        quote: source.quote,
        pageNumber: source.pageNumber,
        startOffset: source.startOffset,
        endOffset: source.endOffset,
      })),
    }),
  );

  // STEP 5: Merge and remove duplicate findings.
  const mergedFindings = normalizeFindings([
    ...individualFindings,
    ...collectiveFindings,
  ]);

  // STEP 6: Convert source IDs into MongoDB ObjectIds.
  const findings = convertFindingsToMongo(mergedFindings);

  // Include individual document summaries in the final result.
  const individualSummaries = individualExtractions
    .map(
      (extraction) => `Document: ${extraction.filename}\n${extraction.summary}`,
    )
    .join("\n\n");

  const finalSummary = [
    collectiveResult.summary,
    "\n\nIndividual Document Summaries:\n",
    individualSummaries,
  ]
    .filter(Boolean)
    .join("\n");

  // STEP 7: Save the complete analysis.
  const analysis = await AnalysisModel.create({
    instruction,
    documentIds: objectIds,
    summary: finalSummary,
    findings,
    mode: collectiveResult.mode,
  });

  return {
    id: analysis._id.toString(),
    instruction: analysis.instruction,
    summary: analysis.summary,
    findings: analysis.findings.map((finding) => ({
      category: finding.category,
      title: finding.title,
      detail: finding.detail,
      severity: finding.severity,
      evidenceType: finding.evidenceType,
      sources: finding.sources.map((source) => ({
        documentId: source.documentId.toString(),
        filename: source.filename,
        quote: source.quote,
        pageNumber: source.pageNumber,
        startOffset: source.startOffset,
        endOffset: source.endOffset,
      })),
    })),
    documentIds: analysis.documentIds.map((id) => id.toString()),
    mode: analysis.mode,
    createdAt: analysis.createdAt,
  };
}

export async function getAnalysisById(analysisId: string) {
  if (!mongoose.Types.ObjectId.isValid(analysisId)) {
    throw new Error("Invalid analysis ID");
  }

  const analysis = await AnalysisModel.findById(analysisId)
    .populate("documentIds", "originalName mimeType fileSize status")
    .lean();

  if (!analysis) {
    throw new Error("Analysis not found");
  }

  return analysis;
}

export async function getAnalyses(page = 1, limit = 20) {
  const skip = (page - 1) * limit;

  const [analyses, total] = await Promise.all([
    AnalysisModel.find()
      .select("instruction summary documentIds mode createdAt findings")
      .populate("documentIds", "originalName status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    AnalysisModel.countDocuments(),
  ]);

  return {
    analyses: analyses.map((analysis) => ({
      ...analysis,
      findingsCount: analysis.findings?.length ?? 0,
      findings: undefined,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function deleteAnalysis(analysisId: string) {
  if (!mongoose.Types.ObjectId.isValid(analysisId)) {
    throw new Error("Invalid analysis ID");
  }

  const analysis = await AnalysisModel.findByIdAndDelete(analysisId);

  if (!analysis) {
    throw new Error("Analysis not found");
  }

  return {
    message: "Analysis deleted successfully",
    id: analysis._id.toString(),
  };
}
