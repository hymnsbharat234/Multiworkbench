"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAnalyses, useDeleteAnalysis } from "@/hooks/analysis/use-analysis";

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function AnalysisHistoryPage() {
  const {
    data: analyses = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useAnalyses();

  const deleteMutation = useDeleteAnalysis();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const filteredAnalyses = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return analyses;

    return analyses.filter((analysis) =>
      `${analysis.instruction} ${analysis.summary}`
        .toLowerCase()
        .includes(term),
    );
  }, [analyses, search]);

  const selectedAnalysis = analyses.find(
    (analysis) => analysis.id === selectedId,
  );

  async function confirmDelete() {
    if (!selectedId) return;

    setDeleteError("");

    try {
      await deleteMutation.mutateAsync(selectedId);
      setSelectedId(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Unable to delete this analysis.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              WORKSPACE RECORDS
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Analysis History
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review and manage your previous document analyses.
            </p>
          </div>

          <Link
            href="/analysis/workspace"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            New analysis
          </Link>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by instruction or summary..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Refresh
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            {filteredAnalyses.length} of {analyses.length} analyses
          </p>
        </section>

        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading analysis history...
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-red-200 bg-white p-6">
            <p className="text-sm text-red-700">
              {error instanceof Error
                ? error.message
                : "Unable to load analysis history."}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 text-sm font-medium text-blue-600 hover:underline">
              Try again
            </button>
          </div>
        ) : filteredAnalyses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="font-semibold text-slate-800">
              {search ? "No matching analyses" : "No analysis history yet"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try a different search phrase."
                : "Run your first multi-document analysis to see it here."}
            </p>

            {!search && (
              <Link
                href="/analysis/workspace"
                className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                Start an analysis
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAnalyses.map((analysis) => (
              <article
                key={analysis.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                        {analysis.mode === "openai" ? "OpenAI" : "Mock AI"}
                      </span>

                      <span className="text-xs text-slate-500">
                        {formatDate(analysis.generatedAt)}
                      </span>
                    </div>

                    <h2 className="mt-3 font-semibold text-slate-900">
                      {analysis.instruction || "Document analysis"}
                    </h2>

                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                      {analysis.summary || "No summary available."}
                    </p>

                    <p className="mt-3 text-xs text-slate-500">
                      {analysis.findings.length} findings ·{" "}
                      {
                        analysis.findings.filter(
                          (finding) => finding.severity === "high",
                        ).length
                      }{" "}
                      high severity
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/analysis/history/${encodeURIComponent(analysis.id)}`}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                      View details
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setSelectedId(analysis.id);
                      }}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selectedAnalysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-analysis-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2
              id="delete-analysis-title"
              className="text-lg font-semibold text-slate-900">
              Delete this analysis?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              This will permanently delete this analysis and its findings. Your
              original uploaded documents will not be deleted.
            </p>

            {deleteError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setSelectedId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700">
                Cancel
              </button>

              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {deleteMutation.isPending ? "Deleting..." : "Delete analysis"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
