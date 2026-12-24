import { EntryForm } from "../../../src/features/journal/EntryForm";
import { useBootstrap } from "../../../src/features/workspace/queries";
import { ActivityIndicator } from "react-native";
import { colors, Notice, Page } from "../../../src/components/ui";

export default function NewEntryScreen() {
  const workspace = useBootstrap();
  if (workspace.isPending) return <Page><ActivityIndicator color={colors.accent} /></Page>;
  if (workspace.isError) return <Page><Notice error>{workspace.error.message}</Notice></Page>;
  return <EntryForm />;
}
