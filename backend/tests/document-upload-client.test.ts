import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../frontend/src/lib/api/client", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

import { apiClient } from "../../frontend/src/lib/api/client";
import { getDocuments, uploadDocuments } from "../../frontend/src/lib/api/document.api";

describe("document upload API contract", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sends each file under documents and reads nested upload results", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      success: true,
      data: { documents: [
        { id: "1", filename: "one.txt", status: "processed" },
        { filename: "two.txt", status: "failed", error: "Processing failed" },
      ] },
    });
    const files = [new File(["one"], "one.txt"), new File(["two"], "two.txt")];

    const result = await uploadDocuments(files);
    const [url, body] = vi.mocked(apiClient.post).mock.calls[0];
    expect(url).toBe("/documents/upload");
    expect((body as FormData).getAll("documents")).toEqual(files);
    expect((body as FormData).getAll("files")).toHaveLength(0);
    expect(result.map(({ filename, status, errorMessage }) => ({ filename, status, errorMessage }))).toEqual([
      { filename: "one.txt", status: "processed", errorMessage: undefined },
      { filename: "two.txt", status: "failed", errorMessage: "Processing failed" },
    ]);
  });

  it("reads documents from the paginated list response", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      success: true,
      data: { documents: [{ _id: "123", originalName: "report.txt", status: "processed" }], pagination: { total: 1 } },
    });
    const documents = await getDocuments();
    expect(documents).toHaveLength(1);
    expect(documents[0]).toMatchObject({ id: "123", filename: "report.txt", status: "processed" });
  });
});