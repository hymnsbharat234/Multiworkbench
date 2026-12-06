"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  FileText,
  Trash2,
  ExternalLink,
  LoaderCircle,
  AlertCircle,
  BrainCircuit,
} from "lucide-react";

import { useAnalyses, useDeleteAnalysis } from "@/hooks/analysis/use-analyses";

interface HistoryItem {
  id?: string;
  _id?: string;
  instruction: string;
  summary?: string;
  mode?: "mock" | "openai";
  createdAt: string;
  findings?: Array<unknown>;
  findingsCount?: number;
  documentIds?: Array<unknown>;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function AnalysisHistory() {
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");

  const { data, isLoading, isError, error } = useAnalyses();
  const deleteMutation = useDeleteAnalysis();

  // Supports both MongoDB's _id and the frontend's normalized id.
  const analyses = (data?.analyses ?? []) as HistoryItem[];

  const filteredAnalyses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return analyses.filter((analysis) => {
      const matchesSearch =
        !query ||
        analysis.instruction?.toLowerCase().includes(query) ||
        analysis.summary?.toLowerCase().includes(query);

      const matchesProvider =
        providerFilter === "all" || analysis.mode === providerFilter;

      return matchesSearch && matchesProvider;
    });
  }, [analyses, search, providerFilter]);

  const handleDelete = (analysis: HistoryItem) => {
    const id = analysis.id ?? analysis._id;
    if (!id) return;

    const confirmed = window.confirm(
      "Delete this analysis? This action cannot be undone.",
    );

    if (confirmed) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <LoaderCircle className="h-7 w-7 animate-spin text-blue-600" />
        <span className="ml-3 text-sm text-gray-500">
          Loading analysis history...
        </span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-2 text-red-700">
          <AlertCircle className="h-5 w-5" />
          <p className="font-medium">Unable to load analysis history</p>
        </div>
        <p className="mt-2 text-sm text-red-600">
          {error instanceof Error ? error.message : "Please try again."}
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          Analysis History
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Review, search, and manage your previous document analyses.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by prompt or summary..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={providerFilter}
          onChange={(event) => setProviderFilter(event.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500">
          <option value="all">All AI providers</option>
          <option value="openai">OpenAI</option>
          <option value="mock">Mock AI</option>
        </select>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {filteredAnalyses.length}{" "}
          {filteredAnalyses.length === 1 ? "analysis" : "analyses"}
        </p>
      </div>

      {filteredAnalyses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <BrainCircuit className="mx-auto h-10 w-10 text-gray-300" />
          <h2 className="mt-4 font-medium text-gray-900">No analyses found</h2>
          <p className="mt-1 text-sm text-gray-500">
            {analyses.length === 0
              ? "Your completed analyses will appear here."
              : "Try changing your search or provider filter."}
          </p>
          {analyses.length === 0 && (
            <Link
              href="/analysis"
              className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
              Start an analysis
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="hidden grid-cols-[minmax(0,2fr)_120px_100px_150px_100px] gap-4 border-b border-gray-200 bg-gray-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 md:grid">
            <span>Analysis</span>
            <span>Provider</span>
            <span>Findings</span>
            <span>Created</span>
            <span className="text-right">Actions</span>
          </div>

          <div className="divide-y divide-gray-100">
            {filteredAnalyses.map((analysis, index) => {
              const id = analysis.id ?? analysis._id ?? "";
              const findingsCount =
                analysis.findingsCount ?? analysis.findings?.length ?? 0;

              return (
                <div
                  key={id || `${analysis.createdAt}-${index}`}
                  className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,2fr)_120px_100px_150px_100px] md:items-center md:gap-4">
                  <div className="min-w-0">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-lg bg-blue-50 p-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-sm font-medium text-gray-900">
                          {analysis.instruction || "Untitled analysis"}
                        </p>
                        {analysis.summary && (
                          <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                            {analysis.summary}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                        analysis.mode === "openai"
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}>
                      {analysis.mode === "openai" ? "OpenAI" : "Mock AI"}
                    </span>
                  </div>

                  <div className="text-sm text-gray-700">
                    <span className="md:hidden text-xs text-gray-400">
                      Findings:{" "}
                    </span>
                    {findingsCount}
                  </div>

                  <div className="text-xs text-gray-500">
                    {formatDate(analysis.createdAt)}
                  </div>

                  <div className="flex items-center gap-2 md:justify-end">
                    {id && (
                      <Link
                        href={`/analysis/${id}`}
                        title="View analysis"
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 hover:text-blue-600">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    )}

                    <button
                      type="button"
                      title="Delete analysis"
                      disabled={!id || deleteMutation.isPending}
                      onClick={() => handleDelete(analysis)}
                      className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
