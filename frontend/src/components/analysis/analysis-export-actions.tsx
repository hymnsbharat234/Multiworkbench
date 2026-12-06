"use client";

import { useState } from "react";
import type { AnalysisResult } from "@/types/analysis.types";

interface Props {
  result: AnalysisResult;
}

function createReportText(result: AnalysisResult): string {
  const lines: string[] = [
    "MULTI-DOCUMENT INTELLIGENCE WORKBENCH",
    "ANALYSIS REPORT",
    "",
    `Instruction: ${result.instruction}`,
    `Generated: ${new Date(result.generatedAt).toLocaleString()}`,
    `AI Mode: ${result.mode}`,
    "",
    "SUMMARY",
    result.summary,
    "",
    "FINDINGS",
    "",
  ];

  result.findings.forEach((finding, index) => {
    lines.push(
      `${index + 1}. ${finding.title}`,
      `Category: ${finding.category}`,
      `Severity: ${finding.severity}`,
      `Evidence type: ${finding.evidenceType ?? "Not specified"}`,
      `Details: ${finding.detail}`,
      "",
      "Source evidence:",
    );

    if (finding.sources.length === 0) {
      lines.push("No source evidence available.");
    } else {
      finding.sources.forEach((source) => {
        lines.push(
          `Document: ${source.filename}`,
          `Quote: ${source.quote}`,
          `Page: ${source.pageNumber ?? "Not available"}`,
          `Offset: ${source.startOffset ?? "Not available"}`,
          "",
        );
      });
    }

    lines.push("----------------------------------------", "");
  });

  return lines.join("\n");
}

function escapeCsv(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function createFindingsCsv(result: AnalysisResult): string {
  const headers = [
    "Finding",
    "Category",
    "Severity",
    "Evidence Type",
    "Details",
    "Source Documents",
    "Source Quotes",
    "Page Numbers",
  ];

  const rows = result.findings.map((finding) => [
    finding.title,
    finding.category,
    finding.severity,
    finding.evidenceType ?? "",
    finding.detail,
    finding.sources.map((source) => source.filename).join("; "),
    finding.sources.map((source) => source.quote).join("; "),
    finding.sources.map((source) => source.pageNumber ?? "").join("; "),
  ]);

  return [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob(["\uFEFF", content], {
    type: `${mimeType};charset=utf-8`,
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}

export function AnalysisExportActions({ result }: Props) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(createReportText(result));
      setCopied(true);
      setError("");

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the report. Check clipboard permissions.");
    }
  }

  function handleTextDownload() {
    downloadFile(
      createReportText(result),
      `analysis-report-${result.id}.txt`,
      "text/plain",
    );
  }

  function handleCsvDownload() {
    downloadFile(
      createFindingsCsv(result),
      `analysis-findings-${result.id}.csv`,
      "text/csv",
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-slate-900">Export analysis</h3>
          <p className="mt-1 text-sm text-slate-500">
            Copy or download your analysis and source evidence.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            {copied ? "Copied!" : "Copy report"}
          </button>

          <button
            type="button"
            onClick={handleTextDownload}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Download TXT
          </button>

          <button
            type="button"
            onClick={handleCsvDownload}
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">
            Download CSV
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
