"use client";

import Link from "next/link";
import {
  Files,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowRight,
  FileText,
  Upload,
  BarChart3,
  RefreshCw,
  Activity,
} from "lucide-react";

import { useDocuments } from "@/hooks/documents/use-documents";
import { useAnalyses } from "@/hooks/analysis/use-analysis";

type Item = Record<string, unknown>;

function getArray(value: unknown): Item[] {
  if (Array.isArray(value)) {
    return value as Item[];
  }

  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;

    for (const key of ["documents", "analyses", "items", "data", "results"]) {
      const result = object[key];

      if (Array.isArray(result)) {
        return result as Item[];
      }

      if (result && typeof result === "object") {
        const nested = getArray(result);
        if (nested.length > 0) return nested;
      }
    }
  }

  return [];
}

function getText(item: Item, keys: string[], fallback = ""): string {
  for (const key of keys) {
    const value = item[key];

    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value);
    }
  }

  return fallback;
}

function getStatus(item: Item): string {
  return getText(item, ["status", "processingStatus"], "unknown").toLowerCase();
}

function formatDate(value: unknown): string {
  if (!value) return "Date unavailable";

  const date = new Date(String(value));

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconClass: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>

        <div className={`rounded-lg p-2 ${iconClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-gray-900">{value}</p>

      <p className="mt-1 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function SectionHeading({
  title,
  href,
  linkText,
}: {
  title: string;
  href: string;
  linkText: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>

      <Link
        href={href}
        className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700">
        {linkText}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  const documentsQuery = useDocuments();
  const analysesQuery = useAnalyses();

  const documents = getArray(documentsQuery.data);
  const analyses = getArray(analysesQuery.data);

  const completedDocuments = documents.filter((document) => {
    const status = getStatus(document);
    return status === "completed" || status === "processed";
  }).length;

  const processingDocuments = documents.filter((document) => {
    const status = getStatus(document);
    return status === "processing" || status === "pending";
  }).length;

  const failedDocuments = documents.filter(
    (document) => getStatus(document) === "failed",
  ).length;

  const totalFindings = analyses.reduce((total, analysis) => {
    const findings = analysis.findings;
    return total + (Array.isArray(findings) ? findings.length : 0);
  }, 0);

  const recentDocuments = [...documents]
    .sort((a, b) => {
      const dateA = new Date(getText(a, ["createdAt", "uploadedAt"])).getTime();

      const dateB = new Date(getText(b, ["createdAt", "uploadedAt"])).getTime();

      return (dateB || 0) - (dateA || 0);
    })
    .slice(0, 5);

  const recentAnalyses = [...analyses]
    .sort((a, b) => {
      const dateA = new Date(
        getText(a, ["createdAt", "generatedAt"]),
      ).getTime();

      const dateB = new Date(
        getText(b, ["createdAt", "generatedAt"]),
      ).getTime();

      return (dateB || 0) - (dateA || 0);
    })
    .slice(0, 5);

  const isLoading = documentsQuery.isLoading || analysesQuery.isLoading;
  const hasError = documentsQuery.isError || analysesQuery.isError;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-600">
            DOCUMENT INTELLIGENCE WORKSPACE
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage documents, extract information and analyse multiple documents
            from one workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/documents"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
            <Upload className="h-4 w-4" />
            Upload Documents
          </Link>

          <Link
            href="/analysis/workspace"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            <BrainCircuit className="h-4 w-4" />
            New Analysis
          </Link>
        </div>
      </div>

      {/* Error message */}
      {hasError && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 text-red-600" />

          <div>
            <p className="font-medium text-red-700">
              Unable to retrieve some dashboard data
            </p>
            <p className="mt-1 text-sm text-red-600">
              Check the Documents and Analysis APIs. You can still use the
              navigation to access other pages.
            </p>
          </div>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Workspace Overview
          </h2>

          <button
            onClick={() => {
              void documentsQuery.refetch();
              void analysesQuery.refetch();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Documents"
            value={documents.length}
            description="Uploaded documents"
            icon={Files}
            iconClass="bg-blue-50 text-blue-600"
          />

          <StatCard
            title="Completed"
            value={completedDocuments}
            description="Successfully processed documents"
            icon={CheckCircle2}
            iconClass="bg-green-50 text-green-600"
          />

          <StatCard
            title="Processing"
            value={processingDocuments}
            description="Pending or currently processing"
            icon={Clock3}
            iconClass="bg-yellow-50 text-yellow-600"
          />

          <StatCard
            title="Failed"
            value={failedDocuments}
            description="Documents with processing errors"
            icon={AlertCircle}
            iconClass="bg-red-50 text-red-600"
          />

          <StatCard
            title="Total Analyses"
            value={analyses.length}
            description="Saved analysis reports"
            icon={BrainCircuit}
            iconClass="bg-purple-50 text-purple-600"
          />

          <StatCard
            title="Total Findings"
            value={totalFindings}
            description="Findings across saved analyses"
            icon={BarChart3}
            iconClass="bg-indigo-50 text-indigo-600"
          />

          <StatCard
            title="Document Success Rate"
            value={
              documents.length > 0
                ? Math.round((completedDocuments / documents.length) * 100)
                : 0
            }
            description="Percentage of completed documents"
            icon={Activity}
            iconClass="bg-teal-50 text-teal-600"
          />

          <StatCard
            title="Workspace Status"
            value={!isLoading && !hasError ? 1 : 0}
            description={
              isLoading
                ? "Loading workspace data"
                : hasError
                  ? "Some services unavailable"
                  : "Dashboard data available"
            }
            icon={CheckCircle2}
            iconClass="bg-gray-100 text-gray-600"
          />
        </div>
      </section>

      {/* Recent documents and analyses */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Recent documents */}
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <SectionHeading
            title="Recent Documents"
            href="/documents"
            linkText="View all"
          />

          {isLoading ? (
            <p className="py-8 text-center text-sm text-gray-500">
              Loading documents...
            </p>
          ) : recentDocuments.length === 0 ? (
            <div className="py-8 text-center">
              <Files className="mx-auto h-10 w-10 text-gray-300" />

              <p className="mt-3 text-sm font-medium text-gray-700">
                No documents uploaded yet
              </p>

              <Link
                href="/documents"
                className="mt-3 inline-flex text-sm font-medium text-blue-600 hover:underline">
                Upload your first document
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentDocuments.map((document, index) => {
                const name = getText(
                  document,
                  ["originalName", "filename", "name"],
                  "Untitled document",
                );

                const status = getStatus(document);
                const id = getText(document, ["id", "_id", "documentId"]);

                return (
                  <div
                    key={id || index}
                    className="flex items-center justify-between gap-3 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-lg bg-blue-50 p-2">
                        <FileText className="h-5 w-5 text-blue-600" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {formatDate(
                            document.createdAt ?? document.uploadedAt,
                          )}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                        status === "completed" || status === "processed"
                          ? "bg-green-50 text-green-700"
                          : status === "failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-yellow-50 text-yellow-700"
                      }`}>
                      {status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent analyses */}
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <SectionHeading
            title="Recent Analyses"
            href="/analysis/history"
            linkText="View history"
          />

          {isLoading ? (
            <p className="py-8 text-center text-sm text-gray-500">
              Loading analyses...
            </p>
          ) : recentAnalyses.length === 0 ? (
            <div className="py-8 text-center">
              <BrainCircuit className="mx-auto h-10 w-10 text-gray-300" />

              <p className="mt-3 text-sm font-medium text-gray-700">
                No analysis reports yet
              </p>

              <Link
                href="/analysis/workspace"
                className="mt-3 inline-flex text-sm font-medium text-blue-600 hover:underline">
                Start your first analysis
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentAnalyses.map((analysis, index) => {
                const id = getText(analysis, ["id", "_id", "analysisId"]);

                const instruction = getText(
                  analysis,
                  ["instruction", "title"],
                  "Document analysis",
                );

                const findings = Array.isArray(analysis.findings)
                  ? analysis.findings.length
                  : 0;

                return (
                  <div
                    key={id || index}
                    className="flex items-center justify-between gap-3 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-lg bg-purple-50 p-2">
                        <BrainCircuit className="h-5 w-5 text-purple-600" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {instruction}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {findings} findings ·{" "}
                          {formatDate(
                            analysis.generatedAt ?? analysis.createdAt,
                          )}
                        </p>
                      </div>
                    </div>

                    {id ? (
                      <Link
                        href={`/analysis/history/${id}`}
                        className="shrink-0 text-sm font-medium text-blue-600 hover:underline">
                        View
                      </Link>
                    ) : (
                      <span className="text-xs text-gray-400">Saved</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Quick actions */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>

        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href="/documents"
            className="group rounded-xl border border-gray-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm">
            <Upload className="h-7 w-7 text-blue-600" />

            <h3 className="mt-4 font-semibold text-gray-900">
              Upload Documents
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Upload PDF, TXT, CSV and image documents.
            </p>

            <div className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-600">
              Open Documents
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/analysis/workspace"
            className="group rounded-xl border border-gray-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm">
            <BrainCircuit className="h-7 w-7 text-purple-600" />

            <h3 className="mt-4 font-semibold text-gray-900">
              Analyse Documents
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Compare multiple documents and identify discrepancies.
            </p>

            <div className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-600">
              Open Analysis Workspace
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/analysis/history"
            className="group rounded-xl border border-gray-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm">
            <HistoryIcon />

            <h3 className="mt-4 font-semibold text-gray-900">
              Analysis History
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Review previous analysis reports and findings.
            </p>

            <div className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-600">
              View History
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}

function HistoryIcon() {
  return <Clock3 className="h-7 w-7 text-teal-600" />;
}
