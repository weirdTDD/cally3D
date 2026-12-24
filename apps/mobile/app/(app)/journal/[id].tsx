import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Alert, Text, View } from "react-native";

import { ActionButton, Heading, Notice, Page, colors, uiStyles } from "../../../src/components/ui";
import { useDeleteEntry, useJournalEntry } from "../../../src/features/journal/queries";

export default function JournalEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useJournalEntry(id);
  const remove = useDeleteEntry();

  const confirmDelete = () => {
    Alert.alert("Delete this entry?", "This permanently removes the note from your personal journal.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          remove.mutate(id, { onSuccess: () => router.back() });
        },
      },
    ]);
  };

  if (entry.isPending) return <Page><ActivityIndicator color={colors.accent} /></Page>;
  if (entry.isError) return <Page><Notice error>{entry.error.message}</Notice></Page>;
  if (!entry.data) return <Page><Notice error>Journal entry not found.</Notice></Page>;

  return (
    <Page>
      <Heading eyebrow="Private journal" title={entry.data.title} subtitle={`Recorded ${new Date(entry.data.occurred_at).toLocaleString()}`} />
      <View style={[uiStyles.card, { minHeight: 180 }]}>
        <Text style={{ color: colors.ink, fontSize: 16, lineHeight: 25 }}>{entry.data.body}</Text>
      </View>
      <Text style={uiStyles.small}>Created {new Date(entry.data.created_at).toLocaleString()}</Text>
      {remove.isError ? <Notice error>{remove.error.message}</Notice> : null}
      <ActionButton
        title="Edit entry"
        onPress={() => router.push({ pathname: "/(app)/journal/[id]/edit", params: { id } })}
        secondary
      />
      <ActionButton title="Delete entry" onPress={confirmDelete} disabled={remove.isPending} secondary />
    </Page>
  );
}
