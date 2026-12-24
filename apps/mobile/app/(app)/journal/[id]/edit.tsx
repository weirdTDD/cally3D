import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator } from "react-native";

import { colors, Notice, Page } from "../../../../src/components/ui";
import { EntryForm } from "../../../../src/features/journal/EntryForm";
import { useJournalEntry } from "../../../../src/features/journal/queries";

export default function EditJournalEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useJournalEntry(id);

  if (entry.isPending) return <Page><ActivityIndicator color={colors.accent} /></Page>;
  if (entry.isError) return <Page><Notice error>{entry.error.message}</Notice></Page>;
  if (!entry.data) return <Page><Notice error>Journal entry not found.</Notice></Page>;
  return (
    <EntryForm
      entryId={entry.data.id}
      initialTitle={entry.data.title}
      initialBody={entry.data.body}
    />
  );
}
