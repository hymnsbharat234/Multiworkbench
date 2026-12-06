"use client";

import { useDocuments } from "@/hooks/documents/use-documents";
import { FileText, LoaderCircle } from "lucide-react";

interface DocumentSelectorProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export default function DocumentSelector({
  selectedIds,
  onChange,
}: DocumentSelectorProps) {
  const query = useDocuments({
    page: 1,
    limit: 50,
    status: "processed",
  });

  function toggleDocument(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
      return;
    }

    if (selectedIds.length >= 10) {
      return;
    }

    onChange([...selectedIds, id]);
  }

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 p-5 text-sm text-slate-500">
        <LoaderCircle size={18} className="animate-spin" />
        Loading processed documents...
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {query.error.message}
      </p>
    );
  }

  const documents = query.data?.documents ?? [];

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
        <FileText className="mx-auto text-slate-400" size={30} />

        <p className="mt-3 font-semibold text-slate-800">
          No processed documents available
        </p>

        <p className="mt-1 text-sm text-slate-500">
          Upload and process documents before starting an analysis.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-800">Select documents</p>

        <span className="text-xs text-slate-500">
          {selectedIds.length} of 10 selected
        </span>
      </div>

      <div className="max-h-80 space-y-2 overflow-y-auto">
        {documents.map((document) => {
          const selected = selectedIds.includes(document.id);

          return (
            <label
              key={document.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                selected
                  ? "border-blue-400 bg-blue-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}>
              <input
                type="checkbox"
                checked={selected}
                disabled={!selected && selectedIds.length >= 10}
                onChange={() => toggleDocument(document.id)}
                className="h-4 w-4 accent-blue-600"
              />

              <FileText size={19} className="shrink-0 text-blue-600" />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {document.filename}
                </p>

                <p className="text-xs text-slate-500">
                  {(document.fileSize / 1024).toFixed(1)} KB
                  {" · "}
                  {document.characterCount ?? 0} characters
                </p>
              </div>

              <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-700">
                Processed
              </span>
            </label>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        Select at least one document. You can select up to 10 documents.
      </p>
    </div>
  );
}
