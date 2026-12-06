import type { ContextDocument } from "../services/context-batching.service.js";
import type { Finding } from "../types/analysis.types.js";

/** Extract explicitly labelled values, retaining their exact source text. */
export function extractDocumentFacts(documents: ContextDocument[]): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const document of documents) {
    for (const chunk of document.chunks) {
      // Match lines without their newline so offsets also work with CRLF text.
      for (const line of chunk.text.matchAll(/[^\r\n]+/g)) {
        const quote = line[0].trim();
        const match = quote.match(
          /^([A-Za-z][A-Za-z0-9 _()./-]{1,60})\s*[:=]\s*(.{1,250})$/,
        );
        if (!match) continue;

        const title = match[1].trim();
        const value = match[2].trim();
        if (!value) continue;

        const startOffset = chunk.startOffset + line.index + line[0].indexOf(quote);
        const key = JSON.stringify([document.documentId, startOffset, quote]);
        if (seen.has(key)) continue;
        seen.add(key);

        findings.push({
          category: "fact",
          title,
          detail: `${title}: ${value}`,
          severity: "low",
          evidenceType: "extracted_fact",
          sources: [{
            documentId: document.documentId,
            filename: document.filename,
            quote,
            startOffset,
            endOffset: startOffset + quote.length,
          }],
        });
      }
    }
  }

  return findings;
}