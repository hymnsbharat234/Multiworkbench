import type { Finding } from "../types/analysis.types.js";
import { extractStructuredFacts } from "./structured-facts.service.js";

export function synthesizeCrossDocumentFindings(
  findings: Finding[],
): Finding[] {
  const facts = extractStructuredFacts(findings);

  const groupedFacts = new Map<string, typeof facts>();

  for (const fact of facts) {
    const existing = groupedFacts.get(fact.field) ?? [];
    existing.push(fact);
    groupedFacts.set(fact.field, existing);
  }

  const discrepancies: Finding[] = [];

  for (const [field, fieldFacts] of groupedFacts) {
    const documentIds = new Set(fieldFacts.map((fact) => fact.documentId));

    if (documentIds.size < 2) continue;

    const distinctValues = new Set(
      fieldFacts.map((fact) => fact.normalizedValue),
    );

    if (distinctValues.size < 2) continue;

    const uniqueSources = new Map<string, Finding["sources"][number]>();

    for (const fact of fieldFacts) {
      const key = [
        fact.documentId,
        fact.source.startOffset ?? "",
        fact.source.quote,
      ].join("::");

      uniqueSources.set(key, fact.source);
    }

    const sources = Array.from(uniqueSources.values());

    const displayValues = fieldFacts
      .map((fact) => `${fact.filename}: ${fact.value}`)
      .join("; ");

    const fieldLabel = field.replace(/_/g, " ");

    discrepancies.push({
      category: "discrepancy",
      title: `Conflicting ${fieldLabel}`,
      detail:
        `Different values for ${fieldLabel} were extracted from multiple documents. ` +
        `The values require manual verification: ${displayValues}.`,
      severity: "medium",
      evidenceType: "extracted_fact",
      sources,
    });
  }

  return discrepancies;
}
