import type {
  DocumentExtraction,
  DocumentExtractionApiResponse,
  ExtractDocumentPayload,
} from "@/types/document-extraction.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

async function handleResponse<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || `Request failed with status ${response.status}`,
    );
  }

  return result as T;
}

export async function getDocumentExtraction(
  documentId: string,
): Promise<DocumentExtraction | null> {
  const response = await fetch(
    `${API_URL}/document-extractions/${documentId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    },
  );

  // A document can exist before independent extraction has been started.
  if (response.status === 404) return null;

  const result = await handleResponse<DocumentExtractionApiResponse>(response);

  return result.data;
}

export async function extractDocument(
  documentId: string,
  payload: ExtractDocumentPayload = {},
): Promise<DocumentExtraction> {
  const response = await fetch(
    `${API_URL}/document-extractions/${documentId}/extract`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  const result = await handleResponse<DocumentExtractionApiResponse>(response);

  return result.data;
}
