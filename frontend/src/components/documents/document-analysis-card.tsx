"use client";

import { useState } from "react";
import type { Document } from "@/types/document.types";
import { useDeleteDocument } from "@/hooks/documents/use-documents";
import { DocumentExtractionPanel } from "./document-extraction-panel";
import { DocumentPreviewDialog } from "./document-preview-dialog";

interface DocumentAnalysisCardProps {
  document: Document;
}

export function DocumentAnalysisCard({ document }: DocumentAnalysisCardProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const deleteMutation = useDeleteDocument();

  const documentId =
    "id" in document
      ? String(document.id)
      : String((document as Document & { _id?: string })._id ?? "");

  const filename =
    document.originalName ?? document.filename ?? "Untitled document";

  const isDeleting = deleteMutation.isPending;

  async function handleDelete() {
    if (!documentId || isDeleting) return;

    setDeleteError("");

    try {
      await deleteMutation.mutateAsync(documentId);
      setShowDeleteConfirmation(false);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete this document.",
      );
    }
  }

  if (!documentId) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-5">
        <p className="text-sm text-red-600">
          Unable to display this document because its ID is missing.
        </p>
      </div>
    );
  }

  return (
    <>
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900">
              {filename}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {document.mimeType} · {document.status ?? "Unknown status"}
            </p>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Preview
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteError("");
                setShowDeleteConfirmation(true);
              }}
              disabled={isDeleting}
              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
              Delete
            </button>
          </div>
        </div>

        {deleteError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {deleteError}
          </div>
        )}

        <div className="mt-4 border-t border-slate-100 pt-4">
          <DocumentExtractionPanel
            documentId={documentId}
            filename={filename}
            documentStatus={document.status}
            processingError={document.errorMessage}
          />
        </div>
      </article>

      {showDeleteConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setShowDeleteConfirmation(false);
            }
          }}>
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-document-title"
            aria-describedby="delete-document-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-xl text-red-600">
              !
            </div>

            <h2
              id="delete-document-title"
              className="mt-4 text-lg font-semibold text-slate-900">
              Delete document?
            </h2>

            <p
              id="delete-document-description"
              className="mt-2 break-words text-sm leading-6 text-slate-600">
              Are you sure you want to delete <strong>{filename}</strong>? This
              action cannot be undone.
            </p>

            {deleteError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteConfirmation(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60">
                {isDeleting ? "Deleting..." : "Delete document"}
              </button>
            </div>
          </section>
        </div>
      )}

      {showPreview && (
        <DocumentPreviewDialog
          documentId={documentId}
          filename={filename}
          onClose={() => setShowPreview(false)}
        />
      )}
    </>
  );
}
