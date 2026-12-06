export type DocumentStatus =
  | "uploaded"
  | "processing"
  | "processed"
  | "unreadable"
  | "failed";

export type SupportedDocumentType =
  | "application/pdf"
  | "text/plain"
  | "text/csv"
  | "image/png"
  | "image/jpeg";

export interface ExtractedDocument {
  documentId: string;
  filename: string;
  mimeType: string;
  content: string;
  characterCount: number;
}

export interface DocumentMetadata {
  originalName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
  status: DocumentStatus;
}
