import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../frontend/src/lib/api/client", () => ({
  API_URL: "https://example.test/api",
  ApiError: class ApiError extends Error {
    constructor(message: string, public status: number) {
      super(message);
    }
  },
  apiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

import { apiClient } from "../../frontend/src/lib/api/client";
import { exportAnalysis, getAnalyses, getAnalysisById } from "../../frontend/src/lib/api/analysis.api";

describe("analysis client", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("normalizes list and detail responses for the analysis UI", async () => {
    const raw = { _id: "123", instruction: "Compare", summary: "Summary", findings: [], createdAt: "2025-01-01T00:00:00.000Z", mode: "openai" };
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: { analyses: [raw] } }).mockResolvedValueOnce({ data: raw });

    const analyses = await getAnalyses();
    expect(analyses).toHaveLength(1);
    expect(analyses[0]).toMatchObject({ id: "123", generatedAt: raw.createdAt, mode: "openai" });
    expect(await getAnalysisById("123")).toEqual(analyses[0]);
  });

  it("downloads CSV exports from the backend", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("header\nvalue", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const anchor = { href: "", download: "", click: vi.fn(), remove: vi.fn() };
    const appendChild = vi.fn();
    vi.stubGlobal("document", { createElement: vi.fn().mockReturnValue(anchor), body: { appendChild } });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:report");
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    await exportAnalysis("id with space", "csv");

    expect(fetchMock).toHaveBeenCalledWith("https://example.test/api/analyses/id%20with%20space/export?format=csv");
    expect(anchor.download).toBe("analysis-id with space.csv");
    expect(anchor.href).toBe("blob:report");
    expect(appendChild).toHaveBeenCalledWith(anchor);
    expect(anchor.click).toHaveBeenCalledOnce();
    expect(anchor.remove).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith("blob:report");
  });

  it("reports backend export errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Analysis not found" }), { status: 404 })));
    await expect(exportAnalysis("missing", "json")).rejects.toMatchObject({ message: "Analysis not found", status: 404 });
  });
});