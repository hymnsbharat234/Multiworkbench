"use client";

import {
  useDocumentExtraction,
  useExtractDocument,
} from "@/hooks/documents/use-document-extraction";
import type { DocumentStatus } from "@/types/document.types";

interface DocumentExtractionPanelProps {
  documentId: string;
  filename: string;
  documentStatus: DocumentStatus;
  processingError?: string;
}

export function DocumentExtractionPanel({
  documentId,
  filename,
  documentStatus,
  processingError,
}: DocumentExtractionPanelProps) {
  const {
    data: extraction,
    isLoading,
    error: queryError,
  } = useDocumentExtraction(documentId, documentStatus === "processed");

  const extractMutation = useExtractDocument();

  const isExtracting = extractMutation.isPending;

  const handleExtract = (forceRefresh = false) => {
    extractMutation.mutate({
      documentId,
      payload: {
        forceRefresh,
      },
    });
  };

  if (documentStatus !== "processed") {
    const failed = documentStatus === "failed" || documentStatus === "unreadable";
    return (
      <div role={failed ? "alert" : undefined} className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">
          {failed ? "Document processing failed" : "Document processing is not complete"}
        </p>
        {processingError && <p className="mt-1 break-words">{processingError}</p>}
        <p className="mt-1">
          {failed
            ? "Upload a readable copy before starting independent analysis."
            : "Independent analysis is available after processing completes."}
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <p className="text-sm text-gray-500">
          Loading extraction for {filename}...
        </p>
      </div>
    );
  }

  if (!extraction && queryError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-medium text-red-700">
          Could not load document extraction.
        </p>
        <p className="mt-1 text-sm text-red-600">{queryError.message}</p>
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-900">
            Independent Document Analysis
          </h3>
          <p className="mt-1 text-sm text-gray-500">{filename}</p>
        </div>

        {extraction && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              extraction.status === "completed"
                ? "bg-green-100 text-green-700"
                : extraction.status === "failed"
                  ? "bg-red-100 text-red-700"
                  : "bg-yellow-100 text-yellow-700"
            }`}>
            {extraction.status.toUpperCase()}
          </span>
        )}
      </div>

      {!extraction && (
        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-sm text-gray-600">
            This document has not been independently analysed yet.
          </p>

          <button
            type="button"
            onClick={() => handleExtract(false)}
            disabled={isExtracting}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
            {isExtracting ? "Extracting..." : "Start Extraction"}
          </button>
        </div>
      )}

      {isExtracting && (
        <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          Analysing document independently. Please wait...
        </div>
      )}

      {extractMutation.isError && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {extractMutation.error.message}
        </div>
      )}

      {extraction?.status === "failed" && (
        <div className="rounded-lg bg-red-50 p-3">
          <p className="text-sm font-medium text-red-700">Extraction failed</p>
          <p className="mt-1 text-sm text-red-600">
            {extraction.errorMessage || "An unexpected error occurred."}
          </p>

          <button
            type="button"
            onClick={() => handleExtract(true)}
            disabled={isExtracting}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
            Retry Extraction
          </button>
        </div>
      )}

      {extraction?.status === "completed" && (
        <>
          <div className="rounded-lg bg-gray-50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Document Summary</h4>

              <span className="text-xs text-gray-500">
                {extraction.mode.toUpperCase()} mode
              </span>
            </div>

            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {extraction.summary || "No summary available."}
            </p>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Extracted Findings</h4>

              <span className="text-xs text-gray-500">
                {extraction.findings.length} findings
              </span>
            </div>

            {extraction.findings.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                No findings were identified in this document.
              </p>
            ) : (
              <div className="space-y-3">
                {extraction.findings.map((finding, index) => (
                  <article
                    key={`${finding.title}-${index}`}
                    className="rounded-lg border border-gray-200 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="font-medium text-gray-900">
                        {finding.title}
                      </h5>

                      <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">
                        {finding.category.replaceAll("_", " ")}
                      </span>

                      <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">
                        {finding.severity}
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      {finding.detail}
                    </p>

                    {finding.evidenceType && (
                      <p className="mt-2 text-xs text-gray-500">
                        Evidence type:{" "}
                        {finding.evidenceType.replaceAll("_", " ")}
                      </p>
                    )}

                    {finding.sources.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Source Evidence
                        </p>

                        {finding.sources.map((source, sourceIndex) => (
                          <blockquote
                            key={`${source.documentId}-${sourceIndex}`}
                            className="border-l-2 border-blue-400 bg-blue-50 p-3 text-sm text-gray-700">
                            &quot;{source.quote}&quot;
                            <p className="mt-2 text-xs text-gray-500">
                              {source.filename}
                              {source.pageNumber
                                ? ` · Page ${source.pageNumber}`
                                : ""}
                            </p>
                          </blockquote>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
            <p className="text-xs text-gray-500">
              Last extracted:{" "}
              {extraction.extractedAt
                ? new Date(extraction.extractedAt).toLocaleString()
                : "Not available"}
            </p>

            <button
              type="button"
              onClick={() => handleExtract(true)}
              disabled={isExtracting}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              {isExtracting ? "Refreshing..." : "Refresh Extraction"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
