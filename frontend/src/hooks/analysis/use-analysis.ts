"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createAnalysis,
  deleteAnalysis,
  getAnalyses,
  getAnalysisById,
} from "@/lib/api/analysis.api";

import type { CreateAnalysisInput } from "@/types/analysis.types";

export const analysisKeys = {
  all: ["analyses"] as const,
  detail: (id: string) => ["analyses", id] as const,
};

export function useCreateAnalysis() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAnalysisInput) => createAnalysis(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: analysisKeys.all,
      });
    },
  });
}

export function useAnalyses() {
  return useQuery({
    queryKey: analysisKeys.all,
    queryFn: getAnalyses,
  });
}

export function useAnalysis(analysisId: string) {
  return useQuery({
    queryKey: analysisKeys.detail(analysisId),
    queryFn: () => getAnalysisById(analysisId),
    enabled: Boolean(analysisId),
  });
}

export function useDeleteAnalysis() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (analysisId: string) => deleteAnalysis(analysisId),
    onSuccess: (_, analysisId) => {
      queryClient.invalidateQueries({
        queryKey: analysisKeys.all,
      });

      queryClient.removeQueries({
        queryKey: analysisKeys.detail(analysisId),
      });
    },
  });
}
