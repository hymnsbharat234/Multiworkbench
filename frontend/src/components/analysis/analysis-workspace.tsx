"use client";

import { useMemo, useState } from "react";
import { useDocuments } from "@/hooks/documents/use-documents";
import { useCreateAnalysis } from "@/hooks/analysis/use-analysis";
import type {
  AnalysisFinding,
  AnalysisResult,
  FindingCategory,
  FindingSeverity,
} from "@/types/analysis.types";
import { AnalysisExportActions } from "./analysis-export-actions";

const EXAMPLE_PROMPTS = [
  "Compare applicant names, addresses, registration numbers and contact details across all selected documents.",
  "Compare the financial figures, including annual revenue, net profit, loan amounts and bank balances. Highlight inconsistencies.",
  "Review these documents for missing information, conflicting dates, expired licences and important obligations.",
];

const CATEGORY_LABELS: Record<FindingCategory, string> = {
  comparison: "Comparison",
  discrepancy: "Discrepancy",
  missing_information: "Missing information",
  fact: "Extracted fact",
  summary: "Summary",
};

const SEVERITY_STYLES: Record<FindingSeverity, string> = {
  low: "bg-slate-100 text-slate-700",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-700",
};

/**
 * A document is eligible for collective analysis when
 * its backend processing status is completed or processed.
 */
function isDocumentProcessed(status: unknown): boolean {
  const normalizedStatus = String(status ?? "")
    .trim()
    .toLowerCase();

  return normalizedStatus === "completed" || normalizedStatus === "processed";
}

function FindingCard({ finding }: { finding: AnalysisFinding }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
          {CATEGORY_LABELS[finding.category] ?? finding.category}
        </span>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            SEVERITY_STYLES[finding.severity] ?? SEVERITY_STYLES.low
          }`}>
          {finding.severity} severity
        </span>

        {finding.evidenceType && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
            {finding.evidenceType === "extracted_fact"
              ? "Extracted fact"
              : "AI interpretation"}
          </span>
        )}
      </div>

      <h3 className="mt-3 font-semibold text-slate-900">{finding.title}</h3>

      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
        {finding.detail}
      </p>

      {finding.sources?.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Source evidence
          </p>

          <div className="space-y-3">
            {finding.sources.map((source, index) => (
              <div
                key={`${source.documentId}-${source.startOffset ?? index}-${index}`}
                className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-700">
                  {source.filename}
                  {source.pageNumber ? ` · Page ${source.pageNumber}` : ""}
                </p>

                <blockquote className="mt-2 border-l-2 border-blue-300 pl-3 text-sm italic leading-6 text-slate-600">
                  “{source.quote}”
                </blockquote>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * Exported so the Analysis History detail page
 * can reuse the same analysis results UI.
 */
export function AnalysisResults({ result }: { result: AnalysisResult }) {
  const [filter, setFilter] = useState("all");

  const filteredFindings = useMemo(() => {
    if (filter === "all") return result.findings;

    return result.findings.filter((finding) => finding.category === filter);
  }, [filter, result.findings]);

  const categories = Array.from(
    new Set(result.findings.map((finding) => finding.category)),
  );

  const highSeverityCount = result.findings.filter(
    (finding) => finding.severity === "high",
  ).length;

  const findingsWithEvidence = result.findings.filter(
    (finding) => finding.sources.length > 0,
  ).length;

  return (
    <section className="space-y-5">
      {/* Export actions */}
      <AnalysisExportActions result={result} />

      {/* Analysis summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Analysis summary
          </h2>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {result.mode === "openai" ? "OpenAI analysis" : "Mock analysis"}
          </span>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
          {result.summary || "No summary was generated."}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-2xl font-bold text-slate-900">
              {result.findings.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Total findings</p>
          </div>

          <div className="rounded-lg bg-red-50 p-4">
            <p className="text-2xl font-bold text-red-700">
              {highSeverityCount}
            </p>
            <p className="mt-1 text-xs text-red-600">High severity</p>
          </div>

          <div className="col-span-2 rounded-lg bg-slate-50 p-4 sm:col-span-1">
            <p className="text-2xl font-bold text-slate-900">
              {findingsWithEvidence}
            </p>
            <p className="mt-1 text-xs text-slate-500">With source evidence</p>
          </div>
        </div>
      </div>

      {/* Findings header and filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Findings ({filteredFindings.length})
        </h2>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          aria-label="Filter findings by category">
          <option value="all">All categories</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category] ?? category}
            </option>
          ))}
        </select>
      </div>

      {/* Findings list */}
      {filteredFindings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No findings in this category.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredFindings.map((finding, index) => (
            <FindingCard
              key={`${finding.category}-${finding.title}-${index}`}
              finding={finding}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function AnalysisWorkspace() {
  const { data: documents = [], isLoading, isError } = useDocuments();

  const analysisMutation = useCreateAnalysis();

  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);

  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [validationError, setValidationError] = useState("");

  // FIX: Accept both backend status values.
  // Documents page displays "processed", while some APIs
  // may return "completed".
  const readableDocuments = useMemo(
    () => documents.filter((document) => isDocumentProcessed(document.status)),
    [documents],
  );

  // Keep only selections that still exist and are processed.
  const validSelectedDocumentIds = selectedDocumentIds.filter((id) =>
    readableDocuments.some((document) => document.id === id),
  );

  function toggleDocument(documentId: string) {
    setSelectedDocumentIds((current) =>
      current.includes(documentId)
        ? current.filter((id) => id !== documentId)
        : [...current, documentId],
    );

    setResult(null);
    setValidationError("");
  }

  function selectAllDocuments() {
    setSelectedDocumentIds(readableDocuments.map((document) => document.id));

    setResult(null);
    setValidationError("");
  }

  function clearSelection() {
    setSelectedDocumentIds([]);
    setResult(null);
    setValidationError("");
  }

  async function handleAnalyze() {
    setValidationError("");
    setResult(null);

    const selectedIds = validSelectedDocumentIds;

    if (selectedIds.length < 2) {
      setValidationError(
        "Select at least two successfully processed documents to compare.",
      );
      return;
    }

    if (!instruction.trim()) {
      setValidationError("Enter an instruction for the AI analysis.");
      return;
    }

    try {
      const analysis = await analysisMutation.mutateAsync({
        documentIds: selectedIds,
        instruction: instruction.trim(),
      });

      setResult(analysis);
    } catch (error) {
      setValidationError(
        error instanceof Error
          ? error.message
          : "Analysis failed. Please try again.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Page heading */}
        <header>
          <p className="text-sm font-medium text-blue-600">
            INTELLIGENCE WORKSPACE
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            AI Document Analysis
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Select documents, describe what you want to investigate, and
            generate evidence-backed insights across your files.
          </p>
        </header>

        {/* Document selection */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                1. Select documents
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Select at least two successfully processed documents.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={selectAllDocuments}
                disabled={readableDocuments.length === 0}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                Select all
              </button>

              <button
                type="button"
                onClick={clearSelection}
                disabled={selectedDocumentIds.length === 0}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                Clear
              </button>
            </div>
          </div>

          {isLoading ? (
            <p className="mt-5 text-sm text-slate-500">Loading documents...</p>
          ) : isError ? (
            <p className="mt-5 text-sm text-red-600">
              Unable to load documents. Please refresh and try again.
            </p>
          ) : readableDocuments.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-slate-300 p-8 text-center">
              <p className="font-medium text-slate-800">
                No processed documents available
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Upload and process documents before starting a comparison.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              {readableDocuments.map((document) => {
                const selected = validSelectedDocumentIds.includes(document.id);

                return (
                  <label
                    key={document.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      selected
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleDocument(document.id)}
                      className="mt-1 h-4 w-4 accent-blue-600"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {document.originalName ?? document.filename}
                      </span>

                      <span className="mt-1 block text-xs text-slate-500">
                        {document.mimeType} · {document.status}
                      </span>
                    </span>

                    {selected && (
                      <span className="text-xs font-semibold text-blue-700">
                        Selected
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          <p className="mt-4 text-xs text-slate-500">
            {validSelectedDocumentIds.length} document
            {validSelectedDocumentIds.length === 1 ? "" : "s"} selected
          </p>
        </section>

        {/* Analysis instruction */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Describe your analysis
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Tell the AI what to compare, verify or extract.
          </p>

          <textarea
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            rows={5}
            maxLength={10000}
            placeholder="Example: Compare the applicant's name, address, registration number, annual revenue and net profit across all selected documents. Identify every inconsistency and cite the source evidence."
            className="mt-5 w-full resize-y rounded-xl border border-slate-300 p-4 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <div className="mt-2 flex justify-between text-xs text-slate-400">
            <span>Be specific about the information you want to compare.</span>

            <span>{instruction.length}/10000</span>
          </div>

          {/* Example prompts */}
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Example instructions
            </p>

            <div className="space-y-2">
              {EXAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setInstruction(prompt)}
                  className="block w-full rounded-lg border border-slate-200 p-3 text-left text-sm text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800">
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Validation error */}
          {validationError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {validationError}
            </div>
          )}

          {/* Run analysis */}
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analysisMutation.isPending || isLoading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
            {analysisMutation.isPending
              ? "Analyzing documents..."
              : "Run AI analysis"}
          </button>

          {analysisMutation.isPending && (
            <p className="mt-3 text-xs text-slate-500">
              Documents are being independently reviewed and collectively
              compared. Larger files may take longer.
            </p>
          )}
        </section>

        {/* Analysis results including export actions */}
        {result && <AnalysisResults result={result} />}
      </div>
    </main>
  );
}
