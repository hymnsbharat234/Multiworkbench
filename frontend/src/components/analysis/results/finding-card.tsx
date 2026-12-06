"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  Lightbulb,
} from "lucide-react";

import type { AnalysisEvidence, AnalysisFinding } from "@/types/analysis.types";

import { categoryLabels, severityStyles } from "./finding-utils";

interface FindingCardProps {
  finding: AnalysisFinding;
  index: number;
  onOpenSource: (source: AnalysisEvidence) => void;
}

export default function FindingCard({
  finding,
  index,
  onOpenSource,
}: FindingCardProps) {
  const Icon =
    finding.category === "discrepancy"
      ? AlertTriangle
      : finding.category === "fact"
        ? CheckCircle2
        : finding.category === "missing_information"
          ? Info
          : Lightbulb;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <div className="mt-0.5 rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <Icon size={20} />
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">
                FINDING #{index + 1}
              </span>

              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                {categoryLabels[finding.category]}
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-900">
              {finding.title}
            </h3>
          </div>
        </div>

        <span
          className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${severityStyles[finding.severity]}`}>
          {finding.severity} severity
        </span>
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
        {finding.detail}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Evidence classification:</span>

        <span className="rounded-md bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700">
          {finding.evidenceType === "extracted_fact"
            ? "Extracted fact"
            : "AI interpretation"}
        </span>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-3 flex items-center gap-2">
          <FileText size={16} className="text-blue-600" />

          <h4 className="text-sm font-semibold text-slate-800">
            Source evidence ({finding.sources.length})
          </h4>
        </div>

        {finding.sources.length === 0 ? (
          <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            No verified source quote is available for this finding. Treat it as
            an unverified interpretation until reviewed.
          </p>
        ) : (
          <div className="space-y-3">
            {finding.sources.map((source, sourceIndex) => (
              <div
                key={`${source.documentId}-${sourceIndex}`}
                className="rounded-xl bg-slate-50 p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <p className="truncate text-xs font-semibold text-slate-700">
                    {source.filename}
                  </p>

                  <button
                    type="button"
                    onClick={() => onOpenSource(source)}
                    className="w-fit text-xs font-semibold text-blue-600 hover:text-blue-700">
                    Open document
                  </button>
                </div>

                <blockquote className="mt-3 border-l-2 border-blue-300 pl-3 text-sm leading-6 text-slate-600">
                  &ldquo;{source.quote}&rdquo;
                </blockquote>

                {source.pageNumber && (
                  <p className="mt-2 text-xs text-slate-400">
                    Page {source.pageNumber}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
