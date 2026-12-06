import express from "express";
import type { Server } from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DocumentExtractionModel } from "../src/models/document-extraction.model.js";
import { DocumentModel } from "../src/models/document.model.js";
import extractionRoutes from "../src/routes/document-extraction.routes.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";

const documentId = "6b150a0876550e00f26118e5";
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/document-extractions", extractionRoutes);
  app.use(errorMiddleware);
  server = await new Promise<Server>((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No test server address");
  baseUrl = `http://127.0.0.1:${address.port}/api/document-extractions`;
});

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

describe("document extraction API", () => {
  it("returns 404 for a valid document ID with no extraction", async () => {
    const findOne = vi.spyOn(DocumentExtractionModel, "findOne").mockReturnValue({ lean: async () => null } as never);
    const response = await fetch(`${baseUrl}/${documentId}`);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: "Document extraction not found" });
    expect(String(findOne.mock.calls[0][0]?.documentId)).toBe(documentId);
  });

  it("returns existing extraction data", async () => {
    vi.spyOn(DocumentExtractionModel, "findOne").mockReturnValue({ lean: async () => ({ documentId, status: "completed" }) } as never);
    const response = await fetch(`${baseUrl}/${documentId}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, data: { documentId, status: "completed" } });
  });

  it("rejects malformed IDs before looking them up", async () => {
    const findOne = vi.spyOn(DocumentExtractionModel, "findOne");
    expect((await fetch(`${baseUrl}/invalid`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/invalid/extract`, { method: "POST" })).status).toBe(400);
    expect(findOne).not.toHaveBeenCalled();
  });

  it("returns a conflict when the document failed initial processing", async () => {
    vi.spyOn(DocumentModel, "findOne").mockReturnValue({ lean: async () => ({ _id: documentId, status: "failed", errorMessage: "bad XRef entry" }) } as never);
    const extractionLookup = vi.spyOn(DocumentExtractionModel, "findOne");
    const response = await fetch(`${baseUrl}/${documentId}/extract`, { method: "POST" });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ success: false, message: expect.stringContaining("processing has not completed successfully") });
    expect(extractionLookup).not.toHaveBeenCalled();
  });

  it("returns 404 when extracting a missing document", async () => {
    vi.spyOn(DocumentModel, "findOne").mockReturnValue({ lean: async () => null } as never);
    const response = await fetch(`${baseUrl}/${documentId}/extract`, { method: "POST" });
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: "Document not found" });
  });

  it("keeps database failures as server errors", async () => {
    vi.spyOn(DocumentExtractionModel, "findOne").mockReturnValue({ lean: async () => { throw new Error("database unavailable"); } } as never);
    const response = await fetch(`${baseUrl}/${documentId}`);
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ success: false, message: "Internal server error" });
  });
});