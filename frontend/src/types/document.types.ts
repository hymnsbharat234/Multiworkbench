export type DocumentStatus = "uploaded" | "processing" | "processed" | "unreadable" | "failed";

export interface Document {
  id: string;
  filename: string;
  originalName?: string;
  storedName?: string;
  mimeType: string;
  fileSize: number;
  status: DocumentStatus;
  pageCount?: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DocumentApiResponse {
  success: boolean;
  message?: string;
  data?: Document | Document[] | { documents: Document[] };
  documents?: Document[];
}

export interface UploadDocumentsResponse {
  success: boolean;
  message?: string;
  data?: Document[] | { documents: Document[] };
  documents?: Document[];
}
