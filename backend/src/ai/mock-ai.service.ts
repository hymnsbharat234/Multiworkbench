import type {
  Finding,
  AnalysisResult,
  Evidence,
} from "../types/analysis.types.js";

interface SourceChunk {
  chunkIndex: number;
  startOffset: number;
  endOffset: number;
  text: string;
}

export interface AnalysisDocument {
  documentId: string;
  filename: string;
  chunks: SourceChunk[];
}

interface ExtractedFact {
  normalizedLabel: string;
  label: string;
  value: string;
  evidence: Evidence;
}

interface MockAnalysisInput {
  instruction: string;
  documents: AnalysisDocument[];
}

const MAX_FACTS_PER_DOCUMENT = 100;

function normalizeLabel(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ");
}

function normalizeValue(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,;]+$/, "");
}

function extractFacts(document: AnalysisDocument): ExtractedFact[] {
  const facts: ExtractedFact[] = [];

  for (const chunk of document.chunks) {
    const lines = chunk.text.split(/\r?\n/);
    let currentOffset = chunk.startOffset;

    for (const line of lines) {
      const trimmedLine = line.trim();

      const match = trimmedLine.match(
        /^([A-Za-z][A-Za-z0-9 _()./-]{1,60})\s*[:=]\s*(.{1,250})$/,
      );

      if (match) {
        const label = match[1].trim();
        const value = match[2].trim();

        const quote = trimmedLine;

        facts.push({
          normalizedLabel: normalizeLabel(label),
          label,
          value,
          evidence: {
            documentId: document.documentId,
            filename: document.filename,
            quote,
            startOffset: currentOffset,
            endOffset: currentOffset + line.length,
          },
        });
      }

      currentOffset += line.length + 1;

      if (facts.length >= MAX_FACTS_PER_DOCUMENT) {
        return facts;
      }
    }
  }

  return facts;
}

function createFactFindings(facts: ExtractedFact[]): Finding[] {
  return facts.map((fact) => ({
    category: "fact",
    title: fact.label,
    detail: `${fact.label}: ${fact.value}`,
    severity: "low",
    sources: [fact.evidence],
  }));
}

function createComparisonFindings(
  documents: AnalysisDocument[],
  allFacts: ExtractedFact[],
): Finding[] {
  const findings: Finding[] = [];

  const groupedFacts = new Map<string, ExtractedFact[]>();

  for (const fact of allFacts) {
    const existing = groupedFacts.get(fact.normalizedLabel) ?? [];
    existing.push(fact);
    groupedFacts.set(fact.normalizedLabel, existing);
  }

  for (const [normalizedLabel, facts] of groupedFacts.entries()) {
    const uniqueValues = new Map<string, ExtractedFact[]>();

    for (const fact of facts) {
      const normalizedValue = normalizeValue(fact.value);
      const existing = uniqueValues.get(normalizedValue) ?? [];

      existing.push(fact);
      uniqueValues.set(normalizedValue, existing);
    }

    if (uniqueValues.size > 1) {
      const sources = facts.map((fact) => fact.evidence);

      const differences = Array.from(uniqueValues.values())
        .map((group) => group[0].value)
        .join(" versus ");

      findings.push({
        category: "discrepancy",
        title: `Conflicting ${normalizedLabel}`,
        detail: `Different values were found for ${normalizedLabel}: ${differences}. Please review the source documents.`,
        severity: "high",
        sources,
      });

      continue;
    }

    const uniqueDocuments = new Set(
      facts.map((fact) => fact.evidence.documentId),
    );

    if (uniqueDocuments.size > 1) {
      findings.push({
        category: "comparison",
        title: `Consistent ${normalizedLabel}`,
        detail: `The documents contain the same value for ${normalizedLabel}: ${facts[0].value}.`,
        severity: "low",
        sources: facts.map((fact) => fact.evidence),
      });
    }
  }

  const documentsWithoutFacts = documents.filter(
    (document) =>
      !allFacts.some(
        (fact) => fact.evidence.documentId === document.documentId,
      ),
  );

  for (const document of documentsWithoutFacts) {
    findings.push({
      category: "missing_information",
      title: `No structured facts extracted from ${document.filename}`,
      detail:
        "The mock analyzer could not identify label-value pairs in this document. This does not mean the document contains no useful information.",
      severity: "medium",
      sources: [],
    });
  }

  return findings;
}

export function runMockAnalysis(input: MockAnalysisInput): AnalysisResult {
  const allFacts: ExtractedFact[] = [];

  for (const document of input.documents) {
    allFacts.push(...extractFacts(document));
  }

  const factFindings = createFactFindings(allFacts);

  const comparisonFindings = createComparisonFindings(
    input.documents,
    allFacts,
  );

  const findings = [...factFindings, ...comparisonFindings];

  const summary =
    `Analysed ${input.documents.length} document(s). ` +
    `Extracted ${allFacts.length} structured fact(s). ` +
    `Generated ${comparisonFindings.length} comparison, discrepancy, ` +
    `or missing-information finding(s). ` +
    `This result was generated using the mock analysis engine.`;

  return {
    instruction: input.instruction,
    summary,
    findings,
    generatedAt: new Date(),
    mode: "mock",
  };
}
