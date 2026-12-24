import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { ActionButton, Notice } from "../../src/components/ui";
import { useAuth } from "../../src/features/auth/auth-context";
import { colors } from "../../src/components/ui";

export default function AuthLayout() {
  const { user, loading, error, retry } = useAuth();
  if (loading) {
    return (
      <View style={{ alignItems: "center", backgroundColor: colors.background, flex: 1, justifyContent: "center" }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (user) return <Redirect href="/(app)/(tabs)" />;
  if (error) {
    return (
      <View style={{ backgroundColor: colors.background, flex: 1, justifyContent: "center", padding: 22 }}>
        <Notice error>{error}</Notice>
        <View style={{ height: 12 }} />
        <ActionButton title="Retry" onPress={retry} />
      </View>
    );
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
