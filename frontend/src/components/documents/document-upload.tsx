"use client";

import { useRef, useState } from "react";
import { useUploadDocuments } from "@/hooks/documents/use-documents";

const ACCEPTED_TYPES = [".pdf", ".txt", ".csv", ".png", ".jpg", ".jpeg"];
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_FILES = 10;

interface DocumentUploadProps {
  onUploadComplete?: () => void;
}

export function DocumentUpload({ onUploadComplete }: DocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const uploadMutation = useUploadDocuments();
  const isUploading = uploadMutation.isPending;

  function validateFiles(files: File[]) {
    setError("");
    setSuccess("");

    if (!files.length) return;

    if (files.length > MAX_FILES) {
      setError(`You can upload a maximum of ${MAX_FILES} files at once.`);
      return;
    }

    const invalidFile = files.find((file) => {
      const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
      return !ACCEPTED_TYPES.includes(extension);
    });

    if (invalidFile) {
      setError(`Unsupported file type: ${invalidFile.name}`);
      return;
    }

    const oversizedFile = files.find((file) => file.size > MAX_FILE_SIZE);

    if (oversizedFile) {
      setError(`${oversizedFile.name} exceeds the 15 MB limit.`);
      return;
    }

    setSelectedFiles(files);
  }

  function handleUpload() {
    if (!selectedFiles.length || isUploading) return;

    setError("");
    setSuccess("");

    uploadMutation.mutate(selectedFiles, {
      onSuccess: (documents) => {
        setSelectedFiles([]);
        const failures = documents.filter((document) => document.status !== "processed");
        if (failures.length > 0) {
          setError(
            failures.map((document) => `${document.filename}: ${document.errorMessage ?? (document.status === "unreadable" ? "No readable text was extracted." : "Processing failed.")}`).join(" "),
          );
          if (failures.length < documents.length) {
            setSuccess(`${documents.length - failures.length} document(s) uploaded successfully.`);
          }
        } else {
          setSuccess("Documents uploaded successfully.");
        }
        onUploadComplete?.();
      },
      onError: (err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to upload documents. Please try again.",
        );
      },
    });
  }

  function formatFileSize(bytes: number) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-900">
          Upload documents
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload multiple documents to extract and compare information.
        </p>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (!isUploading) validateFiles(Array.from(event.dataTransfer.files));
        }}
        onClick={() => {
          if (!isUploading) inputRef.current?.click();
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${
          isDragging
            ? "border-blue-500 bg-blue-50"
            : "border-slate-300 bg-slate-50 hover:border-blue-400"
        } ${isUploading ? "cursor-not-allowed opacity-60" : ""}`}>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(",")}
          disabled={isUploading}
          className="hidden"
          onChange={(event) => {
            validateFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />

        <div className="text-3xl">↑</div>
        <p className="mt-2 font-medium text-slate-800">
          Drag and drop your documents here
        </p>
        <p className="mt-1 text-sm text-blue-600">Or browse files</p>
        <p className="mt-3 text-xs text-slate-400">
          PDF, TXT, CSV, PNG, JPG · 15 MB per file · Maximum 10 files
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      {selectedFiles.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex justify-between">
            <h3 className="text-sm font-semibold text-slate-800">
              Selected files ({selectedFiles.length})
            </h3>
            <button
              type="button"
              disabled={isUploading}
              onClick={() => setSelectedFiles([])}
              className="text-sm text-red-600">
              Clear all
            </button>
          </div>

          <div className="space-y-2">
            {selectedFiles.map((file, index) => (
              <div
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() =>
                    setSelectedFiles((current) =>
                      current.filter((_, fileIndex) => fileIndex !== index),
                    )
                  }
                  className="text-sm text-slate-500 hover:text-red-600">
                  Remove
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleUpload}
            disabled={isUploading}
            className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {isUploading
              ? "Uploading and processing..."
              : `Upload ${selectedFiles.length} document${selectedFiles.length === 1 ? "" : "s"}`}
          </button>
        </div>
      )}
    </section>
  );
}
