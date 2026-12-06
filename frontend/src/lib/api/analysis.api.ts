import { API_URL, ApiError, apiClient } from "./client";
import type {
  AnalysisResult,
  CreateAnalysisInput,
} from "@/types/analysis.types";

function normalizeAnalysis(raw: Record<string, unknown>): AnalysisResult {
  return {
    id: String(raw.id ?? raw._id ?? ""),
    instruction: String(raw.instruction ?? ""),
    summary: String(raw.summary ?? ""),
    findings: Array.isArray(raw.findings)
      ? (raw.findings as AnalysisResult["findings"])
      : [],
    generatedAt: String(
      raw.generatedAt ?? raw.createdAt ?? new Date().toISOString()
    ),
    mode: raw.mode === "openai" ? "openai" : "mock",
  };
}

function unwrapAnalysisResponse(response: unknown): unknown {
  if (!response || typeof response !== "object") return response;

  const payload = response as Record<string, unknown>;
  const data = payload.data;

  if (data && typeof data === "object") {
    const nested = data as Record<string, unknown>;
    return nested.analysis ?? nested;
  }

  return payload.analysis ?? data ?? payload;
}

export async function createAnalysis(
  input: CreateAnalysisInput
): Promise<AnalysisResult> {
  const response = await apiClient.post<unknown>("/analyses", input);
  const data = unwrapAnalysisResponse(response);

  if (!data || typeof data !== "object") {
    throw new Error("The server returned an invalid analysis response.");
  }

  const analysis = normalizeAnalysis(data as Record<string, unknown>);

  if (!analysis.id) {
    throw new Error("The analysis response did not include an analysis ID.");
  }

  return analysis;
}

export async function getAnalyses(): Promise<AnalysisResult[]> {
  const response = await apiClient.get<unknown>("/analyses");
  const payload = response as Record<string, unknown>;

  const data =
    payload?.data && typeof payload.data === "object"
      ? payload.data
      : payload;

  const nested = data as Record<string, unknown>;

  const items = Array.isArray(data)
    ? data
    : Array.isArray(nested.analyses)
      ? nested.analyses
      : Array.isArray(nested.results)
        ? nested.results
        : [];

  return items
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object"
    )
    .map(normalizeAnalysis)
    .filter((analysis) => Boolean(analysis.id));
}

export async function getAnalysisById(
  analysisId: string
): Promise<AnalysisResult> {
  const response = await apiClient.get<unknown>(
    `/analyses/${encodeURIComponent(analysisId)}`
  );

  const data = unwrapAnalysisResponse(response);

  if (!data || typeof data !== "object") {
    throw new Error("The server returned an invalid analysis response.");
  }

  const analysis = normalizeAnalysis(data as Record<string, unknown>);

  if (!analysis.id) {
    throw new Error("The analysis response did not include an analysis ID.");
  }

  return analysis;
}

export async function deleteAnalysis(analysisId: string): Promise<void> {
  await apiClient.delete(`/analyses/${encodeURIComponent(analysisId)}`);
}

export async function exportAnalysis(
  analysisId: string,
  format: "json" | "csv",
): Promise<void> {
  const response = await fetch(
    `${API_URL}/analyses/${encodeURIComponent(analysisId)}/export?format=${format}`,
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new ApiError(result?.message || `Export failed: ${response.status}`, response.status);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `analysis-${analysisId}.${format}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
