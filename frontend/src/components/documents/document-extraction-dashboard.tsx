"use client";

import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";

import type { Document } from "@/types/document.types";
import { getDocumentExtraction } from "@/lib/api/document-extraction.api";

interface DocumentExtractionDashboardProps {
  documents: Document[];
}

type ExtractionStatus =
  | "completed"
  | "processing"
  | "pending"
  | "failed"
  | "not_started"
  | "unavailable";

interface ExtractionStats {
  total: number;
  completed: number;
  processing: number;
  pending: number;
  failed: number;
  notStarted: number;
  unavailable: number;
  completionPercentage: number;
}

function getDocumentId(document: Document): string {
  return "id" in document
    ? String(document.id)
    : String((document as Document & { _id?: string })._id ?? "");
}

function getDocumentFilename(document: Document): string {
  return "filename" in document
    ? document.filename
    : String(
        (document as Document & { originalName?: string }).originalName ??
          "Untitled document",
      );
}

function StatCard({
  title,
  value,
  description,
}: {
  title: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
      <p className="mt-1 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function getStatusPresentation(status: ExtractionStatus) {
  const styles: Record<ExtractionStatus, string> = {
    completed: "bg-green-100 text-green-700",
    processing: "bg-blue-100 text-blue-700",
    pending: "bg-yellow-100 text-yellow-700",
    failed: "bg-red-100 text-red-700",
    not_started: "bg-gray-100 text-gray-700",
    unavailable: "bg-orange-100 text-orange-700",
  };

  const labels: Record<ExtractionStatus, string> = {
    completed: "Completed",
    processing: "Processing",
    pending: "Pending",
    failed: "Failed",
    not_started: "Not started",
    unavailable: "Unavailable",
  };

  return {
    className: styles[status],
    label: labels[status],
  };
}

export function DocumentExtractionDashboard({
  documents,
}: DocumentExtractionDashboardProps) {
  const documentIds = useMemo(() => documents.map(getDocumentId), [documents]);

  const extractionQueries = useQueries({
    queries: documentIds.map((documentId, index) => ({
      queryKey: ["document-extractions", documentId],
      queryFn: () => getDocumentExtraction(documentId),
      enabled: Boolean(documentId) && documents[index].status === "processed",
      retry: false,
      refetchInterval: 15000,
      staleTime: 0,
    })),
  });

  const stats = useMemo<ExtractionStats>(() => {
    const result: ExtractionStats = {
      total: documents.length,
      completed: 0,
      processing: 0,
      pending: 0,
      failed: 0,
      notStarted: 0,
      unavailable: 0,
      completionPercentage: 0,
    };

    extractionQueries.forEach((query, index) => {
      const documentStatus = documents[index].status;
      if (documentStatus === "failed" || documentStatus === "unreadable") {
        result.failed += 1;
        return;
      }
      if (documentStatus !== "processed") {
        result.pending += 1;
        return;
      }
      if (query.isPending || query.isLoading) {
        return;
      }

      if (query.isError) {
        result.unavailable += 1;
        return;
      }

      switch (query.data?.status) {
        case "completed":
          result.completed += 1;
          break;
        case "processing":
          result.processing += 1;
          break;
        case "pending":
          result.pending += 1;
          break;
        case "failed":
          result.failed += 1;
          break;
        default:
          result.notStarted += 1;
      }
    });

    result.completionPercentage =
      result.total > 0
        ? Math.round((result.completed / result.total) * 100)
        : 0;

    return result;
  }, [documents, extractionQueries]);

  const isLoading = extractionQueries.some(
    (query, index) => documents[index].status === "processed" && (query.isPending || query.isLoading),
  );

  return (
    <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Document Extraction Dashboard
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Live independent extraction statistics.
          </p>
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          Auto refresh: 15 seconds
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Total Documents"
          value={stats.total}
          description="Uploaded documents"
        />

        <StatCard
          title="Completed"
          value={stats.completed}
          description="Successfully extracted"
        />

        <StatCard
          title="Processing"
          value={stats.processing}
          description="Currently analysing"
        />

        <StatCard
          title="Failed"
          value={stats.failed}
          description="Extraction errors"
        />

        <StatCard
          title="Pending"
          value={stats.pending}
          description="Waiting for extraction"
        />

        <StatCard
          title="Not Started"
          value={stats.notStarted}
          description="No extraction record"
        />

        <StatCard
          title="Unavailable"
          value={stats.unavailable}
          description="Could not retrieve status"
        />

        <StatCard
          title="Completion"
          value={stats.completionPercentage}
          description="Percentage completed"
        />
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium text-gray-700">Extraction Progress</span>
          <span className="font-semibold text-gray-900">
            {stats.completionPercentage}%
          </span>
        </div>

        <div
          className="h-3 overflow-hidden rounded-full bg-gray-100"
          role="progressbar"
          aria-valuenow={stats.completionPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Document extraction completion">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-500"
            style={{
              width: `${stats.completionPercentage}%`,
            }}
          />
        </div>

        {isLoading && (
          <p className="text-xs text-gray-500">
            Retrieving extraction status...
          </p>
        )}
      </div>

      <div>
        <h3 className="mb-3 font-semibold text-gray-900">
          Individual Document Status
        </h3>

        {documents.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
            No documents uploaded yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {documents.map((document, index) => {
              const query = extractionQueries[index];

              let status: ExtractionStatus = "not_started";

              if (document.status === "failed" || document.status === "unreadable") {
                status = "failed";
              } else if (document.status !== "processed") {
                status = "pending";
              } else if (query?.isPending || query?.isLoading) {
                status = "pending";
              } else if (query?.isError) {
                status = "unavailable";
              } else if (query?.data?.status) {
                status = query.data.status;
              }

              const presentation = getStatusPresentation(status);

              return (
                <div
                  key={documentIds[index] || index}
                  className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {getDocumentFilename(document)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {query?.data?.findings?.length ?? 0} findings
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${presentation.className}`}>
                    {presentation.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
