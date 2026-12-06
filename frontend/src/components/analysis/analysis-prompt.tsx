"use client";

import { Sparkles } from "lucide-react";

import { analysisTemplates } from "./analysis-templates";

interface AnalysisPromptProps {
  instruction: string;
  onChange: (value: string) => void;
}

export default function AnalysisPrompt({
  instruction,
  onChange,
}: AnalysisPromptProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">
          Analysis instruction
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Describe what you want the AI to analyse.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {analysisTemplates.map((template) => (
          <button
            type="button"
            key={template.id}
            onClick={() => onChange(template.instruction)}
            className={`rounded-xl border p-4 text-left transition ${
              instruction === template.instruction
                ? "border-blue-400 bg-blue-50"
                : "border-slate-200 hover:border-blue-300"
            }`}>
            <p className="text-sm font-semibold text-slate-800">
              {template.title}
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              {template.description}
            </p>
          </button>
        ))}
      </div>

      <div>
        <label
          htmlFor="analysis-instruction"
          className="mb-2 block text-sm font-semibold text-slate-800">
          Your prompt
        </label>

        <textarea
          id="analysis-instruction"
          value={instruction}
          onChange={(event) => onChange(event.target.value)}
          rows={6}
          maxLength={5000}
          placeholder="Example: Compare the company name, registration number, address and annual revenue across all documents. Identify inconsistencies and missing information."
          className="w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        />

        <div className="mt-2 flex justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Sparkles size={13} />
            Natural language supported
          </span>

          <span>{instruction.length}/5000</span>
        </div>
      </div>
    </div>
  );
}
