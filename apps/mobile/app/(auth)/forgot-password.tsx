import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ActionButton, Field, Heading, Notice, Page } from "../../src/components/ui";
import { supabase } from "../../src/lib/supabase";

const schema = z.object({ email: z.string().email("Enter a valid email address.") });
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });
  const submit = handleSubmit(async ({ email }) => {
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      setMessage(
        error
          ? { text: error.message, error: true }
          : { text: "If the account exists, a password reset email is on its way.", error: false },
      );
    } catch {
      setMessage({ text: "Could not request a reset email. Check your connection and try again.", error: true });
    } finally {
      setBusy(false);
    }
  });

  return (
    <Page>
      <Heading title="Reset password" subtitle="We'll send a reset link to the email address on your account." />
      {message ? <Notice error={message.error}>{message.text}</Notice> : null}
      <Field label="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" control={control} name="email" error={errors.email?.message} />
      <ActionButton title="Send reset link" onPress={submit} disabled={busy} />
      <Link href="/(auth)/login" style={{ color: "#176b54", fontSize: 15, fontWeight: "700" }}>Back to sign in</Link>
    </Page>
  );
}
