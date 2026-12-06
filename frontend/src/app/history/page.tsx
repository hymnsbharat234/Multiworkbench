import DashboardShell from "@/components/layout/dashboard-shell";
import AnalysisHistory from "@/components/analysis/history/analysis-history";

export default function HistoryPage() {
  return (
    <DashboardShell>
      <AnalysisHistory />
    </DashboardShell>
  );
}
