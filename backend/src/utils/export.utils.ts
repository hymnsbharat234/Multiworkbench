interface ExportFinding {
  category: string;
  title: string;
  detail: string;
  severity: string;
  evidenceType?: string;
  sources: Array<{
    filename: string;
    quote: string;
  }>;
}

interface ExportAnalysis {
  id: string;
  instruction: string;
  summary: string;
  mode: string;
  createdAt: Date | string;
  findings: ExportFinding[];
}

function escapeCsv(value: unknown): string {
  const text = String(value ?? "");

  return `"${text.replace(/"/g, '""')}"`;
}

export function createAnalysisCsv(analysis: ExportAnalysis): string {
  const headers = [
    "Finding Category",
    "Title",
    "Details",
    "Severity",
    "Evidence Type",
    "Source Documents",
    "Evidence Quotes",
  ];

  const rows = analysis.findings.map((finding) => [
    finding.category,
    finding.title,
    finding.detail,
    finding.severity,
    finding.evidenceType ?? "",
    finding.sources.map((source) => source.filename).join("; "),
    finding.sources.map((source) => source.quote).join("; "),
  ]);

  return [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\n");
}

export function createAnalysisJson(analysis: ExportAnalysis): string {
  return JSON.stringify(analysis, null, 2);
}
