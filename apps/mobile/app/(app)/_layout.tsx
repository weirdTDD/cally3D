import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { ActionButton, Notice, colors } from "../../src/components/ui";
import { useAuth } from "../../src/features/auth/auth-context";

export default function AppLayout() {
  const { user, scope, loading, error, retry } = useAuth();
  if (loading) {
    return (
      <View style={{ alignItems: "center", backgroundColor: colors.background, flex: 1, justifyContent: "center" }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={{ backgroundColor: colors.background, flex: 1, gap: 14, justifyContent: "center", padding: 22 }}>
        <Notice error>{error}</Notice>
        <ActionButton title="Retry" onPress={retry} />
      </View>
    );
  }
  if (!user) return <Redirect href="/(auth)/login" />;
  return <Stack key={scope?.version} screenOptions={{ headerShown: false }} />;
}
