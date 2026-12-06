import type { Finding, Evidence } from "../types/analysis.types.js";
import type { AnalysisDocument } from "./mock-ai.service.js";

interface ValidatedSource extends Evidence {
  documentId: string;
  filename: string;
  quote: string;
}

function findExactQuote(
  quote: string,
  document: AnalysisDocument,
  preferredOffset?: number,
): { startOffset: number; endOffset: number } | null {
  const candidates: Array<{
    startOffset: number;
    endOffset: number;
  }> = [];

  for (const chunk of document.chunks) {
    let searchFrom = 0;

    while (searchFrom < chunk.text.length) {
      const index = chunk.text.indexOf(quote, searchFrom);

      if (index === -1) break;

      candidates.push({
        startOffset: chunk.startOffset + index,
        endOffset: chunk.startOffset + index + quote.length,
      });

      searchFrom = index + 1;
    }
  }

  if (candidates.length === 0) return null;

  if (preferredOffset !== undefined) {
    candidates.sort(
      (a, b) =>
        Math.abs(a.startOffset - preferredOffset) -
        Math.abs(b.startOffset - preferredOffset),
    );
  }

  return candidates[0];
}

/**
 * Validates evidence against the original extracted document chunks.
 *
 * Page numbers are omitted because the current chunk model does not
 * retain page-level text boundaries reliably.
 */
export function validateFindingEvidence(
  findings: Finding[],
  documents: AnalysisDocument[],
): Finding[] {
  const documentsById = new Map(
    documents.map((document) => [document.documentId, document]),
  );

  const validatedFindings: Finding[] = [];

  for (const finding of findings) {
    const validatedSources: ValidatedSource[] = [];

    for (const source of finding.sources ?? []) {
      const document = documentsById.get(source.documentId);

      if (!document) continue;

      const quote = source.quote?.trim();

      if (!quote) continue;

      const match = findExactQuote(quote, document, source.startOffset);

      if (!match) continue;

      validatedSources.push({
        documentId: document.documentId,
        filename: document.filename,
        quote,
        startOffset: match.startOffset,
        endOffset: match.endOffset,
      });
    }

    const uniqueSources = Array.from(
      new Map(
        validatedSources.map((source) => [
          `${source.documentId}:${source.startOffset}:${source.quote}`,
          source,
        ]),
      ).values(),
    );

    // Factual findings must have at least one verified source.
    if (
      ["fact", "comparison", "discrepancy"].includes(finding.category) &&
      uniqueSources.length === 0
    ) {
      continue;
    }

    validatedFindings.push({
      ...finding,
      evidenceType:
        uniqueSources.length > 0
          ? (finding.evidenceType ?? "extracted_fact")
          : "ai_interpretation",
      sources: uniqueSources,
    });
  }

  return validatedFindings;
}
