"use client";

import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "@/lib/api/settings.api";

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: settingsApi.get,
    staleTime: 60_000,
    retry: 1,
  });
}
