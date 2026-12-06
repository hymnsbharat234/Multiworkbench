"use client";

import { useState } from "react";
import { useDocuments } from "@/hooks/documents/use-documents";
import { DocumentUpload } from "@/components/documents/document-upload";
import { DocumentAnalysisCard } from "@/components/documents/document-analysis-card";
import { DocumentExtractionDashboard } from "@/components/documents/document-extraction-dashboard";

export default function DocumentsPage() {
  const [showAllDocuments, setShowAllDocuments] = useState(false);

  const {
    data: documents = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useDocuments();

  const visibleDocuments = showAllDocuments ? documents : documents.slice(0, 6);

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Page heading */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              DOCUMENT WORKSPACE
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Documents
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Upload, extract, review and manage information across your
              documents.
            </p>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50">
            Refresh documents
          </button>
        </header>

        {/* Upload section */}
        <DocumentUpload onUploadComplete={() => refetch()} />

        {/* Extraction overview */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Extraction overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Track independent extraction results for your uploaded documents.
            </p>
          </div>

          {isLoading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading extraction overview...
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 bg-white p-6">
              <p className="text-sm text-red-700">
                {error instanceof Error
                  ? error.message
                  : "Unable to load documents."}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-3 text-sm font-medium text-blue-600 hover:underline">
                Try again
              </button>
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="font-medium text-slate-800">
                No documents uploaded yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Upload your first documents to see extraction progress here.
              </p>
            </div>
          ) : (
            <DocumentExtractionDashboard documents={documents} />
          )}
        </section>

        {/* Document list */}
        <section>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Uploaded documents
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {documents.length} document{documents.length === 1 ? "" : "s"}{" "}
                in your workspace
              </p>
            </div>

            {documents.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllDocuments((current) => !current)}
                className="text-sm font-medium text-blue-600 hover:text-blue-700">
                {showAllDocuments ? "Show less" : "View all documents"}
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading documents...
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm text-slate-600">
                Documents could not be loaded.
              </p>
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="font-medium text-slate-800">
                Your workspace is empty
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Upload PDF, TXT, CSV or image files to get started.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {visibleDocuments.map((document) => (
                <DocumentAnalysisCard key={document.id} document={document} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
