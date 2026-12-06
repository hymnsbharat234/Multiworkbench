import { apiClient } from "./client";

import type {
  Document,
  DocumentApiResponse,
  UploadDocumentsResponse,
} from "@/types/document.types";

interface BackendDocument {
  _id?: string;
  id?: string;
  originalName?: string;
  filename?: string;
  storedName?: string;
  mimeType?: string;
  fileSize?: number;
  status?: Document["status"];
  pageCount?: number;
  errorMessage?: string;
  error?: string;
  createdAt?: string;
  updatedAt?: string;
}

function normalizeDocument(raw: BackendDocument): Document {
  return {
    id: String(raw._id ?? raw.id ?? ""),
    filename: raw.originalName ?? raw.filename ?? "Untitled document",
    originalName: raw.originalName,
    storedName: raw.storedName,
    mimeType: raw.mimeType ?? "application/octet-stream",
    fileSize: raw.fileSize ?? 0,
    status: raw.status ?? "uploaded",
    pageCount: raw.pageCount,
    errorMessage: raw.errorMessage ?? raw.error,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt,
  };
}

function extractDocuments(
  response: DocumentApiResponse | UploadDocumentsResponse,
): Document[] {
  const rawData = response.data ?? response.documents ?? [];

  const documents = Array.isArray(rawData)
    ? rawData
    : "documents" in rawData
      ? rawData.documents
      : [rawData];

  return documents.map((document) =>
    normalizeDocument(document as unknown as BackendDocument),
  );
}

export async function getDocuments(): Promise<Document[]> {
  const response = await apiClient.get<DocumentApiResponse>("/documents");

  return extractDocuments(response);
}

export async function getDocumentById(documentId: string): Promise<Document> {
  const response = await apiClient.get<DocumentApiResponse>(
    `/documents/${documentId}`,
  );

  if (!response.data || Array.isArray(response.data) || "documents" in response.data) {
    throw new Error("Invalid document response");
  }

  return normalizeDocument(response.data as unknown as BackendDocument);
}

export async function uploadDocuments(files: File[]): Promise<Document[]> {
  if (files.length === 0) {
    throw new Error("Select at least one file");
  }

  const formData = new FormData();

  files.forEach((file) => {
    formData.append("documents", file);
  });

  const response = await apiClient.post<UploadDocumentsResponse>(
    "/documents/upload",
    formData,
  );

  return extractDocuments(response);
}

export async function deleteDocument(documentId: string): Promise<void> {
  await apiClient.delete(`/documents/${documentId}`);
}
