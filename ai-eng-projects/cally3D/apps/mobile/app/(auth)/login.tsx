import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ActionButton, Field, Heading, Notice, Page, uiStyles } from "../../src/components/ui";
import { supabase } from "../../src/lib/supabase";
import { Text, View } from "react-native";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});
type FormValues = z.infer<typeof schema>;

export default function LoginScreen() {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const submit = handleSubmit(async ({ email, password }) => {
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
    } catch {
      setMessage("Sign-in failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  });

  return (
    <Page>
      <Heading eyebrow="Cally3D · Your space" title="Welcome back" subtitle="Sign in to continue to your private workspace." />
      {message ? <Notice error>{message}</Notice> : null}
      <Field
        label="Email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="you@example.com"
        control={control}
        name="email"
        error={errors.email?.message}
      />
      <Field
        label="Password"
        autoCapitalize="none"
        autoComplete="current-password"
        secureTextEntry
        textContentType="password"
        placeholder="At least 8 characters"
        control={control}
        name="password"
        error={errors.password?.message}
      />
      <ActionButton title="Sign in" onPress={submit} disabled={busy} />
      <Link href="/(auth)/forgot-password" style={uiStyles.link}>Forgot your password?</Link>
      <View style={{ alignItems: "center", gap: 8 }}>
        <Text style={uiStyles.small}>New to Cally3D?</Text>
        <Link href="/(auth)/register" style={uiStyles.link}>Create an account</Link>
      </View>
    </Page>
  );
}
