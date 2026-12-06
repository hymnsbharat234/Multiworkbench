"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getDocuments,
  uploadDocuments,
  deleteDocument,
} from "@/lib/api/document.api";

import type { Document } from "@/types/document.types";

export const documentKeys = {
  all: ["documents"] as const,
  lists: () => [...documentKeys.all, "list"] as const,
  detail: (id: string) => [...documentKeys.all, id] as const,
};

export function useDocuments() {
  return useQuery<Document[]>({
    queryKey: documentKeys.lists(),
    queryFn: getDocuments,
    staleTime: 30_000,
  });
}

export function useUploadDocuments() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadDocuments,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: documentKeys.all,
      });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: documentKeys.all,
      });
    },
  });
}
