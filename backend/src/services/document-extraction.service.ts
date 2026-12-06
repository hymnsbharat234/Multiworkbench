import mongoose from "mongoose";

import { DocumentModel } from "../models/document.model.js";
import { DocumentExtractionModel } from "../models/document-extraction.model.js";
import { ApiError } from "../utils/api-error.js";

import { analyzeDocuments } from "../ai/ai.service.js";
import { analyzeInBatches } from "../ai/batch-analysis.service.js";

import type { AnalysisDocument } from "../ai/mock-ai.service.js";
import type { ContextDocument } from "./context-batching.service.js";

interface ExtractDocumentInput {
  documentId: string;
  instruction?: string;
  forceRefresh?: boolean;
}

const DEFAULT_EXTRACTION_INSTRUCTION = `
Independently analyse this document.

Extract:
- Document purpose and type.
- Company, applicant, or person names.
- Business and registered addresses.
- Registration and licence numbers.
- Phone numbers and email addresses.
- Dates, validity periods, and obligations.
- Revenue, expenses, profit, assets, liabilities, and loan amounts.
- Important key-value fields and financial information.

Provide a concise document summary.

Do not compare this document with any other document.
Do not invent information.
Preserve exact source quotations.
Clearly distinguish extracted facts from interpretations.
`;

function combineFindings<
  T extends {
    category: string;
    title: string;
    sources: Array<{
      documentId: unknown;
      quote: string;
      startOffset?: number;
    }>;
  },
>(findings: T[]): T[] {
  const unique = new Map<string, T>();

  for (const finding of findings) {
    const sourceKey = finding.sources
      .map(
        (source) =>
          `${String(source.documentId)}:${source.startOffset ?? ""}:${source.quote}`,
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

export async function extractDocumentIndependently(
  input: ExtractDocumentInput,
) {
  if (!mongoose.Types.ObjectId.isValid(input.documentId)) {
    throw new Error("Invalid document ID");
  }

  const document = await DocumentModel.findOne({
    _id: input.documentId,
  }).lean();

  if (!document) {
    throw new ApiError(404, "Document not found");
  }

  if (document.status !== "processed") {
    throw new ApiError(
      409,
      "Document processing has not completed successfully. Check the document status and upload a readable copy if processing failed.",
    );
  }

  const documentId = document._id.toString();

  // Reuse an existing completed extraction unless refresh is requested.
  const existingExtraction = await DocumentExtractionModel.findOne({
    documentId: document._id,
  });

  if (existingExtraction?.status === "completed" && !input.forceRefresh) {
    return existingExtraction;
  }

  const extractionRecord = await DocumentExtractionModel.findOneAndUpdate(
    { documentId: document._id },
    {
      $set: {
        filename: document.originalName,
        status: "processing",
        errorMessage: null,
      },
      $setOnInsert: {
        summary: "",
        findings: [],
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  );

  if (!extractionRecord) {
    throw new Error("Could not initialise document extraction");
  }

  try {
    const contextDocument: ContextDocument = {
      documentId,
      filename: document.originalName,
      chunks: (document.chunks ?? []).map((chunk) => ({
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
        startOffset: chunk.startOffset,
        endOffset: chunk.endOffset,
      })),
    };

    if (contextDocument.chunks.length === 0) {
      throw new Error("No extracted text is available for this document");
    }

    const instruction =
      input.instruction?.trim() || DEFAULT_EXTRACTION_INSTRUCTION;

    // Analyse this document independently.
    const result = await analyzeInBatches(
      [contextDocument],
      instruction,
      async (batchDocuments, batchInstruction) => {
        const aiDocuments: AnalysisDocument[] = batchDocuments.map(
          (batchDocument) => ({
            documentId: batchDocument.documentId,
            filename: batchDocument.filename,
            chunks: batchDocument.chunks.map((chunk) => ({
              chunkIndex: chunk.chunkIndex,
              text: chunk.text,
              startOffset: chunk.startOffset,
              endOffset: chunk.endOffset,
            })),
          }),
        );

        const batchResult = await analyzeDocuments(
          batchInstruction,
          aiDocuments,
        );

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

    // Convert evidence document IDs to MongoDB ObjectIds before saving.
    const findings = result.findings.map((finding) => ({
      category: finding.category,
      title: finding.title,
      detail: finding.detail,
      severity: finding.severity,
      evidenceType: finding.evidenceType ?? "ai_interpretation",
      sources: finding.sources.map((source) => {
        if (!mongoose.Types.ObjectId.isValid(source.documentId)) {
          throw new Error("AI returned an invalid evidence document ID");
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

    const saved = await DocumentExtractionModel.findByIdAndUpdate(
      extractionRecord._id,
      {
        $set: {
          filename: document.originalName,
          summary: result.summary,
          findings: combineFindings(findings),
          status: "completed",
          mode: result.mode,
          errorMessage: null,
          extractedAt: new Date(),
        },
      },
      { new: true },
    );

    if (!saved) {
      throw new Error("Could not save document extraction");
    }

    return saved;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Document extraction failed";

    await DocumentExtractionModel.findByIdAndUpdate(extractionRecord._id, {
      $set: {
        status: "failed",
        errorMessage: message,
      },
    });

    throw error;
  }
}

export async function getDocumentExtraction(documentId: string) {
  if (!mongoose.Types.ObjectId.isValid(documentId)) {
    throw new Error("Invalid document ID");
  }

  return DocumentExtractionModel.findOne({
    documentId: new mongoose.Types.ObjectId(documentId),
  }).lean();
}
