"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  Info,
  BrainCircuit,
  ArrowLeft,
  LoaderCircle,
  Check,
} from "lucide-react";

import type { AnalysisEvidence, AnalysisFinding, AnalysisResult } from "@/types/analysis.types";

import { useAnalysis } from "@/hooks/analysis/use-analysis";
import { exportAnalysis } from "@/lib/api/analysis.api";

import { filterFindings, getFindingStats } from "./finding-utils";

import FindingCard from "./finding-card";
import ResultsToolbar from "./results-toolbar";
import { DocumentPreviewDialog } from "@/components/documents/document-preview-dialog";

interface AnalysisResultsProps {
  analysisId: string;
}

const EMPTY_FINDINGS: AnalysisFinding[] = [];

function StatCard({
  label,
  value,
  icon: Icon,
  description,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Icon size={22} />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function buildCopyText(analysis: AnalysisResult): string {
  const lines = [
    "DOCUMENT INTELLIGENCE ANALYSIS",
    "",
    `Instruction: ${analysis.instruction}`,
    `AI Provider: ${analysis.mode}`,
    `Created: ${new Date(analysis.generatedAt).toLocaleString()}`,
    "",
    "SUMMARY",
    analysis.summary,
    "",
    "FINDINGS",
  ];

  analysis.findings.forEach((finding, index) => {
    lines.push(
      "",
      `${index + 1}. ${finding.title}`,
      `Category: ${finding.category}`,
      `Severity: ${finding.severity}`,
      `Evidence type: ${finding.evidenceType}`,
      `Details: ${finding.detail}`,
      "Sources:",
    );

    finding.sources.forEach((source) => {
      lines.push(`- ${source.filename}`, `  Quote: ${source.quote}`);
    });
  });

  return lines.join("\n");
}

export default function AnalysisResults({ analysisId }: AnalysisResultsProps) {
  const query = useAnalysis(analysisId);

  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [search, setSearch] = useState("");
  const [previewSource, setPreviewSource] = useState<AnalysisEvidence | null>(null);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState("");
  const [exporting, setExporting] = useState(false);

  const analysis = query.data;

  const findings = analysis?.findings ?? EMPTY_FINDINGS;

  const stats = useMemo(() => getFindingStats(findings), [findings]);

  const filteredFindings = useMemo(
    () => filterFindings(findings, category, severity, search),
    [findings, category, severity, search],
  );

  async function handleCopy() {
    if (!analysis) return;

    setCopying(true);
    setActionError("");

    try {
      await navigator.clipboard.writeText(buildCopyText(analysis));
      setCopied(true);

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError(
        "Could not copy the results. Check your browser clipboard permissions.",
      );
    } finally {
      setCopying(false);
    }
  }

  async function handleExport(format: "json" | "csv") {
    setExporting(true);
    setActionError("");

    try {
      await exportAnalysis(analysisId, format);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  if (query.isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
        <LoaderCircle size={20} className="animate-spin" />
        Loading analysis results...
      </div>
    );
  }

  if (query.isError || !analysis) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <AlertTriangle size={32} className="mx-auto text-red-500" />

        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Unable to load analysis
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {query.error instanceof Error
            ? query.error.message
            : "The requested analysis could not be found."}
        </p>

        <Link
          href="/history"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
          <ArrowLeft size={16} />
          Back to history
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <Link
            href="/history"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600">
            <ArrowLeft size={16} />
            Analysis history
          </Link>

          <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
            <BrainCircuit size={17} />
            AI Analysis Report
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Analysis Results
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            {analysis.instruction}
          </p>
        </div>

        <span className="w-fit rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
          Analysis completed
        </span>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <CheckCircle2 size={19} className="text-green-600" />

          <h2 className="font-bold text-slate-900">Executive Summary</h2>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
          {analysis.summary}
        </p>

        <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>
            Provider:{" "}
            <strong className="capitalize text-slate-700">
              {analysis.mode}
            </strong>
          </span>

          <span>
            Findings: <strong className="text-slate-700">{stats.total}</strong>
          </span>

          <span>
            Created:{" "}
            <strong className="text-slate-700">
              {new Date(analysis.generatedAt).toLocaleString()}
            </strong>
          </span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Findings"
          value={stats.total}
          icon={FileText}
          description="All generated findings"
        />

        <StatCard
          label="Discrepancies"
          value={stats.discrepancies}
          icon={AlertTriangle}
          description="Potential conflicting information"
        />

        <StatCard
          label="Missing Information"
          value={stats.missingInformation}
          icon={Info}
          description="Information requiring review"
        />

        <StatCard
          label="Extracted Facts"
          value={stats.facts}
          icon={CheckCircle2}
          description={`${stats.highSeverity} high-severity findings`}
        />
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Detailed Findings
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Every finding is displayed with its supporting evidence.
            </p>
          </div>

          <p className="text-xs text-slate-500">
            Showing {filteredFindings.length} of {findings.length} findings
          </p>
        </div>

        <ResultsToolbar
          category={category}
          severity={severity}
          search={search}
          onCategoryChange={setCategory}
          onSeverityChange={setSeverity}
          onSearchChange={setSearch}
          onCopy={handleCopy}
          onExport={handleExport}
          copying={copying}
        />

        {copied && (
          <p className="flex items-center gap-2 text-sm font-medium text-green-700">
            <Check size={16} />
            Analysis results copied.
          </p>
        )}

        {exporting && (
          <p className="text-sm text-slate-500">Preparing report download...</p>
        )}

        {filteredFindings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <FileText size={32} className="mx-auto text-slate-300" />

            <h3 className="mt-3 font-semibold text-slate-800">
              No matching findings
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your filters or search phrase.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFindings.map((finding, index) => (
              <FindingCard
                key={`${finding.category}-${finding.title}-${index}`}
                finding={finding}
                index={index}
                onOpenSource={setPreviewSource}
              />
            ))}
          </div>
        )}
      </div>

      {previewSource && (
        <DocumentPreviewDialog
          documentId={previewSource.documentId}
          filename={previewSource.filename}
          onClose={() => setPreviewSource(null)}
        />
      )}
    </div>
  );
}
