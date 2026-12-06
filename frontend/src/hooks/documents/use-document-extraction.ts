"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  extractDocument,
  getDocumentExtraction,
} from "@/lib/api/document-extraction.api";

import type { ExtractDocumentPayload } from "@/types/document-extraction.types";

export const documentExtractionKeys = {
  all: ["document-extractions"] as const,

  detail: (documentId: string) =>
    [...documentExtractionKeys.all, documentId] as const,
};

export function useDocumentExtraction(documentId: string, enabled = true) {
  return useQuery({
    queryKey: documentExtractionKeys.detail(documentId),
    queryFn: () => getDocumentExtraction(documentId),
    enabled: Boolean(documentId) && enabled,
    retry: false,
    staleTime: 30_000,
  });
}

export function useExtractDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      documentId,
      payload,
    }: {
      documentId: string;
      payload?: ExtractDocumentPayload;
    }) => extractDocument(documentId, payload),

    onSuccess: (extraction) => {
      queryClient.setQueryData(
        documentExtractionKeys.detail(extraction.documentId),
        extraction,
      );

      queryClient.invalidateQueries({
        queryKey: documentExtractionKeys.all,
      });
    },
    onError: (_error, { documentId }) => {
      queryClient.invalidateQueries({
        queryKey: documentExtractionKeys.detail(documentId),
      });
    },
  });
}
