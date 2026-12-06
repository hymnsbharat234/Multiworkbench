import DashboardShell from "@/components/layout/dashboard-shell";
import { AnalysisWorkspace } from "@/components/analysis/analysis-workspace";

export default function AnalysisPage() {
  return (
    <DashboardShell>
      <div className="space-y-7">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
            <span>AI Workspace</span>
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Multi-Document Analysis
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Select documents, describe your analysis requirements and discover
            insights across your files.
          </p>
        </div>

        <AnalysisWorkspace />
      </div>
    </DashboardShell>
  );
}
