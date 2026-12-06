import { describe, expect, it } from "vitest";
import { extractDocumentFacts } from "../src/ai/document-fact-extraction.service.js";
import { analyzeInBatches } from "../src/ai/batch-analysis.service.js";
import type { ContextDocument } from "../src/services/context-batching.service.js";

function document(documentId: string, text: string, startOffset = 0): ContextDocument {
  return {
    documentId,
    filename: `${documentId}.txt`,
    chunks: [{ chunkIndex: 0, text, startOffset, endOffset: startOffset + text.length }],
  };
}

describe("extractDocumentFacts", () => {
  it("extracts labelled values with exact CRLF and whitespace offsets", () => {
    const text = "Header\r\n  Company Name: Example Ltd  \r\nLoan Amount = 100\r\nEmpty:   ";
    const findings = extractDocumentFacts([document("a", text, 10)]);
    expect(findings.map(({ title, detail }) => ({ title, detail }))).toEqual([
      { title: "Company Name", detail: "Company Name: Example Ltd" },
      { title: "Loan Amount", detail: "Loan Amount: 100" },
    ]);
    for (const finding of findings) {
      const source = finding.sources[0];
      expect(source.documentId).toBe("a");
      expect(source.filename).toBe("a.txt");
      expect(text.slice(source.startOffset! - 10, source.endOffset! - 10)).toBe(source.quote);
      expect(finding.evidenceType).toBe("extracted_fact");
    }
  });

  it("deduplicates repeated overlapping chunks without merging distinct documents", () => {
    const first = document("a", "Company Name: Example Ltd");
    first.chunks.push({ ...first.chunks[0], chunkIndex: 1 });
    expect(extractDocumentFacts([first, document("b", first.chunks[0].text)])).toHaveLength(2);
  });

  it("participates in batch analysis and cross-document comparisons", async () => {
    const result = await analyzeInBatches(
      [document("a", "Company Name: Example Ltd"), document("b", "Company Name: Other Ltd")],
      "Compare documents",
      async () => ({ summary: "Analysed", findings: [], mode: "mock" }),
    );
    expect(result.findings.filter((finding) => finding.category === "fact")).toHaveLength(2);
    expect(result.findings.some((finding) => finding.title === "Conflicting company name")).toBe(true);
  });
});