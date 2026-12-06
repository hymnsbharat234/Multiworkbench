"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

interface DocumentPreviewDialogProps {
  documentId: string;
  filename: string;
  onClose: () => void;
}

interface PreviewDocument {
  id?: string;
  _id?: string;
  originalName?: string;
  filename?: string;
  mimeType?: string;
  fileSize?: number;
  status?: string;
  pageCount?: number;
  extractedText?: string;
  errorMessage?: string;
  createdAt?: string;
}

function formatFileSize(bytes?: number) {
  if (bytes === undefined) return "Unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentPreviewDialog({
  documentId,
  filename,
  onClose,
}: DocumentPreviewDialogProps) {
  const [document, setDocument] = useState<PreviewDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDocument() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/documents/${encodeURIComponent(documentId)}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ?? result.error ?? "Unable to load document.",
          );
        }

        const data =
          result.data?.document ?? result.data ?? result.document ?? result;

        setDocument(data as PreviewDocument);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load document preview.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDocument();

    return () => controller.abort();
  }, [documentId]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const displayName = document?.originalName ?? document?.filename ?? filename;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-preview-title"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div className="min-w-0">
            <h2
              id="document-preview-title"
              className="truncate text-lg font-semibold text-slate-900">
              {displayName}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Extracted document preview
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            ✕
          </button>
        </header>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center p-8 text-sm text-slate-500">
            Loading document preview...
          </div>
        ) : error ? (
          <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 border-b border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
              <MetadataItem
                label="Status"
                value={document?.status ?? "Unknown"}
              />
              <MetadataItem
                label="File size"
                value={formatFileSize(document?.fileSize)}
              />
              <MetadataItem
                label="Pages"
                value={
                  document?.pageCount !== undefined
                    ? String(document.pageCount)
                    : "N/A"
                }
              />
              <MetadataItem
                label="Format"
                value={document?.mimeType ?? "Unknown"}
              />
            </div>

            {document?.errorMessage && (
              <div className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                Processing error: {document.errorMessage}
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                Extracted text
              </h3>

              {document?.extractedText?.trim() ? (
                <pre className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-700">
                  {document.extractedText}
                </pre>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                  <p className="font-medium text-slate-700">
                    No extracted text available
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    The document may still be processing, or text extraction may
                    have failed.
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        <footer className="flex justify-end border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700">
            Close preview
          </button>
        </footer>
      </section>
    </div>
  );
}

function MetadataItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 truncate text-sm font-medium capitalize text-slate-800">
        {value}
      </p>
    </div>
  );
}
