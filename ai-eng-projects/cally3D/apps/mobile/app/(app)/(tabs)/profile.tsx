import { useState } from "react";
import { Text } from "react-native";

import { ActionButton, Heading, Notice, Page, uiStyles } from "../../../src/components/ui";
import { useAuth } from "../../../src/features/auth/auth-context";
import { supabase } from "../../../src/lib/supabase";

export default function ProfileScreen() {
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    setError(null);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) setError(signOutError.message);
    } catch {
      setError("Sign out failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <Heading eyebrow="Personal account" title="Profile" subtitle="Your Cally3D account and session." />
      <Text style={uiStyles.small}>Signed in as</Text>
      <Text style={{ color: "#18332d", fontSize: 17, fontWeight: "700" }}>{user?.email}</Text>
      {error ? <Notice error>{error}</Notice> : null}
      <ActionButton title="Sign out" onPress={() => void signOut()} disabled={busy} secondary />
    </Page>
  );
}
