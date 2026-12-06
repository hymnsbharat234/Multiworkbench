import express from "express";
import fs from "node:fs/promises";
import type { Server } from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AnalysisModel } from "../src/models/analysis.model.js";
import { DocumentModel } from "../src/models/document.model.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import documentRoutes from "../src/routes/document.routes.js";

const documentId = "6b150fcd88c61e9ee33e3504";
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = express();
  app.use("/api/documents", documentRoutes);
  app.use(errorMiddleware);
  server = await new Promise<Server>((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No test server address");
  baseUrl = `http://127.0.0.1:${address.port}/api/documents`;
});

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

describe("document deletion API", () => {
  it("returns a conflict without deleting a document referenced by an analysis", async () => {
    vi.spyOn(DocumentModel, "findById").mockResolvedValue({ _id: documentId, storedName: "document.txt" } as never);
    const exists = vi.spyOn(AnalysisModel, "exists").mockResolvedValue({ _id: "analysis-id" } as never);
    const deleteOne = vi.spyOn(DocumentModel, "deleteOne");
    const unlink = vi.spyOn(fs, "unlink");

    const response = await fetch(`${baseUrl}/${documentId}`, { method: "DELETE" });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      success: false,
      message: "This document is referenced by saved analyses. Delete the linked analyses before deleting this document.",
    });
    expect(exists).toHaveBeenCalledWith({ documentIds: documentId });
    expect(deleteOne).not.toHaveBeenCalled();
    expect(unlink).not.toHaveBeenCalled();
  });

  it("deletes an unreferenced document", async () => {
    vi.spyOn(DocumentModel, "findById").mockResolvedValue({ _id: documentId, storedName: "document.txt" } as never);
    vi.spyOn(AnalysisModel, "exists").mockResolvedValue(null);
    const deleteOne = vi.spyOn(DocumentModel, "deleteOne").mockResolvedValue({ deletedCount: 1 } as never);
    const unlink = vi.spyOn(fs, "unlink").mockResolvedValue(undefined);

    const response = await fetch(`${baseUrl}/${documentId}`, { method: "DELETE" });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, message: "Document deleted successfully" });
    expect(deleteOne).toHaveBeenCalledWith({ _id: documentId });
    expect(unlink).toHaveBeenCalledOnce();
  });

  it("rejects malformed IDs before looking them up", async () => {
    const findById = vi.spyOn(DocumentModel, "findById");
    const response = await fetch(`${baseUrl}/invalid`, { method: "DELETE" });
    expect(response.status).toBe(400);
    expect(findById).not.toHaveBeenCalled();
  });

  it("hides unexpected database errors", async () => {
    vi.spyOn(DocumentModel, "findById").mockRejectedValue(new Error("database unavailable"));
    const response = await fetch(`${baseUrl}/${documentId}`, { method: "DELETE" });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ success: false, message: "Internal server error" });
  });
});