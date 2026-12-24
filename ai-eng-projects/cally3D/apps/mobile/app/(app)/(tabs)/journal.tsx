import { Link } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { ActionButton, Heading, Notice, Page, colors, uiStyles } from "../../../src/components/ui";
import { useJournalEntries } from "../../../src/features/journal/queries";
import { useBootstrap } from "../../../src/features/workspace/queries";

export default function JournalScreen() {
  const workspace = useBootstrap();
  const journal = useJournalEntries(workspace.isSuccess);

  return (
    <Page>
      <Heading eyebrow="Only you can see this" title="Personal journal" subtitle="Your records stay yours, in a simple chronological timeline." />
      {workspace.isError ? <Notice error>{workspace.error.message}</Notice> : null}
      {journal.isPending || workspace.isPending ? <ActivityIndicator color={colors.accent} /> : null}
      {journal.isError ? (
        <View style={{ gap: 12 }}>
          <Notice error>{journal.error.message}</Notice>
          <ActionButton title="Try again" onPress={() => void journal.refetch()} />
        </View>
      ) : null}
      {journal.data?.items.length === 0 ? (
        <View style={[uiStyles.card, { gap: 10 }]}>
          <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "800" }}>A blank page</Text>
          <Text style={uiStyles.small}>Start your timeline with a note. You can edit or remove it later.</Text>
        </View>
      ) : null}
      {journal.data?.items.map((entry) => (
        <Link key={entry.id} href={{ pathname: "/(app)/journal/[id]", params: { id: entry.id } }} asChild>
          <Pressable accessibilityRole="link" style={[uiStyles.card, { gap: 8 }]}>
            <View style={{ alignItems: "flex-start", flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text numberOfLines={1} style={{ color: colors.ink, flex: 1, fontSize: 17, fontWeight: "800" }}>{entry.title}</Text>
              <Text style={uiStyles.small}>{new Date(entry.occurred_at).toLocaleDateString()}</Text>
            </View>
            <Text numberOfLines={3} style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>{entry.body}</Text>
          </Pressable>
        </Link>
      ))}
      <Link href="/(app)/journal/new" asChild>
        <Pressable accessibilityRole="button" style={{ alignItems: "center", backgroundColor: colors.accent, borderRadius: 13, justifyContent: "center", minHeight: 52 }}>
          <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800" }}>New entry</Text>
        </Pressable>
      </Link>
    </Page>
  );
}
