import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "../../lib/api-client";
import type { JournalEntry, JournalEntryPage } from "../../types/api";

export const journalKey = ["journal-entries"] as const;

export function useJournalEntries(enabled = true) {
  return useQuery({
    queryKey: journalKey,
    queryFn: () => apiRequest<JournalEntryPage>("/api/v1/journal-entries?limit=50&offset=0"),
    enabled,
  });
}

export function useJournalEntry(id: string) {
  return useQuery({
    queryKey: [...journalKey, id],
    queryFn: () => apiRequest<JournalEntry>(`/api/v1/journal-entries/${id}`),
    enabled: Boolean(id),
  });
}

export function useSaveEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      title,
      body,
    }: {
      id?: string;
      title: string;
      body: string;
    }) =>
      apiRequest<JournalEntry>(
        id ? `/api/v1/journal-entries/${id}` : "/api/v1/journal-entries",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify({ title, body }),
        },
      ),
    onSuccess: async (entry) => {
      await queryClient.invalidateQueries({ queryKey: journalKey });
      queryClient.setQueryData([...journalKey, entry.id], entry);
    },
  });
}

export function useDeleteEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/v1/journal-entries/${id}`, { method: "DELETE" }),
    onSuccess: async (_, id) => {
      queryClient.removeQueries({ queryKey: [...journalKey, id] });
      await queryClient.invalidateQueries({ queryKey: journalKey });
    },
  });
}
