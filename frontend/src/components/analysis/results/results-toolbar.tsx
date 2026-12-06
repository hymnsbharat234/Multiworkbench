"use client";

import {
  Search,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
} from "lucide-react";

interface ResultsToolbarProps {
  category: string;
  severity: string;
  search: string;
  onCategoryChange: (value: string) => void;
  onSeverityChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onCopy: () => void;
  onExport: (format: "json" | "csv") => void;
  copying: boolean;
}

export default function ResultsToolbar({
  category,
  severity,
  search,
  onCategoryChange,
  onSeverityChange,
  onSearchChange,
  onCopy,
  onExport,
  copying,
}: ResultsToolbarProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search findings..."
              className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-400"
            />
          </div>

          <select
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400">
            <option value="">All categories</option>
            <option value="discrepancy">Discrepancies</option>
            <option value="comparison">Comparisons</option>
            <option value="missing_information">Missing information</option>
            <option value="fact">Extracted facts</option>
            <option value="summary">Summaries</option>
          </select>

          <select
            value={severity}
            onChange={(event) => onSeverityChange(event.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400">
            <option value="">All severity levels</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCopy}
            disabled={copying}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Copy size={15} />
            {copying ? "Copying..." : "Copy"}
          </button>

          <button
            type="button"
            onClick={() => onExport("json")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <FileJson size={15} />
            JSON
          </button>

          <button
            type="button"
            onClick={() => onExport("csv")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700">
            <FileSpreadsheet size={15} />
            CSV
          </button>
        </div>
      </div>
    </section>
  );
}
