import { afterEach, describe, expect, it, vi } from "vitest";
import { getDocumentExtraction } from "../../frontend/src/lib/api/document-extraction.api";

afterEach(() => vi.unstubAllGlobals());

describe("document extraction client", () => {
  it("treats a 404 as an extraction that has not started", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(getDocumentExtraction("document-id")).resolves.toBeNull();
  });

  it("returns an existing extraction", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: { status: "completed" } })));
    await expect(getDocumentExtraction("document-id")).resolves.toEqual({ status: "completed" });
  });

  it("does not mistake server failures for missing extractions", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ message: "Service not found" }, { status: 500 })));
    await expect(getDocumentExtraction("document-id")).rejects.toThrow("Service not found");
  });
});