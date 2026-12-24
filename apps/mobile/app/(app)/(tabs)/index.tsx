import { Link, router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { ActionButton, Heading, Notice, Page, colors, uiStyles } from "../../../src/components/ui";
import { useAuth } from "../../../src/features/auth/auth-context";
import { useJournalEntries } from "../../../src/features/journal/queries";
import { useBootstrap } from "../../../src/features/workspace/queries";

export default function HomeScreen() {
  const { user } = useAuth();
  const workspace = useBootstrap();
  const journal = useJournalEntries(workspace.isSuccess);
  const greeting = workspace.data?.profile.display_name || user?.email?.split("@")[0] || "there";

  return (
    <Page>
      <Heading eyebrow="Your personal workspace" title={`Hello, ${greeting}`} subtitle="A private place for the moments, ideas and work you want to keep." />
      {workspace.isPending ? <ActivityIndicator color={colors.accent} /> : null}
      {workspace.isError ? <Notice error>{workspace.error.message}</Notice> : null}
      <View style={[uiStyles.card, { gap: 15 }]}>
        <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "800" }}>Your journal</Text>
        {journal.isPending ? <ActivityIndicator color={colors.accent} /> : null}
        {journal.isError ? <Notice error>{journal.error.message}</Notice> : null}
        {journal.data?.items.length === 0 ? (
          <Text style={uiStyles.small}>Your timeline is ready. Add a first note whenever you like.</Text>
        ) : null}
        {journal.data?.items.slice(0, 3).map((entry) => (
          <Link key={entry.id} href={{ pathname: "/(app)/journal/[id]", params: { id: entry.id } }} asChild>
            <Pressable style={{ borderTopColor: colors.border, borderTopWidth: 1, gap: 4, paddingTop: 12 }}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: "700" }}>{entry.title}</Text>
              <Text numberOfLines={2} style={uiStyles.small}>{entry.body}</Text>
            </Pressable>
          </Link>
        ))}
        <Link href="/(app)/(tabs)/journal" asChild>
          <Pressable accessibilityRole="link">
            <Text style={uiStyles.link}>Open journal →</Text>
          </Pressable>
        </Link>
      </View>
      <ActionButton title="Write a journal entry" onPress={() => router.push("/(app)/journal/new")} />
      <Text style={uiStyles.small}>Your journal is private. Nothing is shared with a project unless you choose to share it.</Text>
    </Page>
  );
}
