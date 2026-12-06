import type {
  FindingCategory,
  FindingSeverity,
  AnalysisFinding,
} from "@/types/analysis.types";

export const categoryLabels: Record<FindingCategory, string> = {
  comparison: "Comparison",
  discrepancy: "Discrepancy",
  missing_information: "Missing Information",
  fact: "Extracted Fact",
  summary: "Summary",
};

export const severityStyles: Record<FindingSeverity, string> = {
  low: "bg-blue-50 text-blue-700",
  medium: "bg-amber-50 text-amber-700",
  high: "bg-red-50 text-red-700",
};

export function getFindingStats(findings: AnalysisFinding[]) {
  return {
    total: findings.length,

    discrepancies: findings.filter(
      (finding) => finding.category === "discrepancy",
    ).length,

    missingInformation: findings.filter(
      (finding) => finding.category === "missing_information",
    ).length,

    facts: findings.filter((finding) => finding.category === "fact").length,

    highSeverity: findings.filter((finding) => finding.severity === "high")
      .length,
  };
}

export function filterFindings(
  findings: AnalysisFinding[],
  category: string,
  severity: string,
  search: string,
): AnalysisFinding[] {
  return findings.filter((finding) => {
    const categoryMatch = !category || finding.category === category;

    const severityMatch = !severity || finding.severity === severity;

    const searchText = [
      finding.title,
      finding.detail,
      ...finding.sources.map((source) => `${source.filename} ${source.quote}`),
    ]
      .join(" ")
      .toLowerCase();

    const searchMatch = !search || searchText.includes(search.toLowerCase());

    return categoryMatch && severityMatch && searchMatch;
  });
}
