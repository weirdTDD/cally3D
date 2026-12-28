import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "../../lib/api-client";
import type { JournalEntry, JournalEntryPage } from "../../types/api";
import { useAuth } from "../auth/auth-context";

function useJournalScope() {
  const { scope } = useAuth();
  const journalKey = ["journal-entries", scope?.userId, scope?.version] as const;
  function requireCurrentSession() {
    if (!scope || scope.signal.aborted) throw new Error("Session changed.");
  }
  return { scope, journalKey, requireCurrentSession };
}

export function useJournalEntries(enabled = true) {
  const { scope, journalKey } = useJournalScope();
  return useQuery({
    queryKey: journalKey,
    queryFn: ({ signal }) =>
      apiRequest<JournalEntryPage>("/api/v1/journal-entries?limit=50&offset=0", scope, { signal }),
    enabled: enabled && Boolean(scope),
  });
}

export function useJournalEntry(id: string) {
  const { scope, journalKey } = useJournalScope();
  return useQuery({
    queryKey: [...journalKey, id],
    queryFn: ({ signal }) =>
      apiRequest<JournalEntry>(`/api/v1/journal-entries/${id}`, scope, { signal }),
    enabled: Boolean(scope && id),
  });
}

export function useSaveEntry() {
  const queryClient = useQueryClient();
  const { scope, journalKey, requireCurrentSession } = useJournalScope();
  return useMutation({
    mutationKey: [...journalKey, "save"],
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
        scope,
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify({ title, body }),
        },
      ),
    onSuccess: async (entry) => {
      requireCurrentSession();
      await queryClient.invalidateQueries({ queryKey: journalKey });
      requireCurrentSession();
      queryClient.setQueryData([...journalKey, entry.id], entry);
    },
  });
}

export function useDeleteEntry() {
  const queryClient = useQueryClient();
  const { scope, journalKey, requireCurrentSession } = useJournalScope();
  return useMutation({
    mutationKey: [...journalKey, "delete"],
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/v1/journal-entries/${id}`, scope, { method: "DELETE" }),
    onSuccess: async (_, id) => {
      requireCurrentSession();
      queryClient.removeQueries({ queryKey: [...journalKey, id] });
      await queryClient.invalidateQueries({ queryKey: journalKey });
      requireCurrentSession();
    },
  });
}
