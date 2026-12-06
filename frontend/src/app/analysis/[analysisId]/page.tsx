"use client";

import { useParams } from "next/navigation";

import DashboardShell from "@/components/layout/dashboard-shell";
import AnalysisResults from "@/components/analysis/results/analysis-results";

export default function AnalysisResultPage() {
  const params = useParams<{ analysisId: string }>();

  return (
    <DashboardShell>
      <AnalysisResults analysisId={params.analysisId} />
    </DashboardShell>
  );
}
