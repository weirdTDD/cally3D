import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ActionButton, Field, Heading, Notice, Page, uiStyles } from "../../src/components/ui";
import { supabase } from "../../src/lib/supabase";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(80),
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
type FormValues = z.infer<typeof schema>;

export default function RegisterScreen() {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const submit = handleSubmit(async ({ name, email, password }) => {
    setBusy(true);
    setMessage(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: name.trim() } },
      });
      if (error) {
        setMessage(error.message);
      } else if (!data.session) {
        setMessage("Check your email to confirm your account, then return to sign in.");
      }
    } catch {
      setMessage("Registration failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  });

  return (
    <Page>
      <Heading eyebrow="Cally3D · Your space" title="Create your account" subtitle="Start with a private workspace that belongs to you." />
      {message ? <Notice error={message.startsWith("Check your email") ? false : true}>{message}</Notice> : null}
      <Field label="Name" autoCapitalize="words" autoComplete="name" textContentType="name" placeholder="Your name" control={control} name="name" error={errors.name?.message} />
      <Field label="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="you@example.com" control={control} name="email" error={errors.email?.message} />
      <Field label="Password" autoCapitalize="none" autoComplete="new-password" secureTextEntry textContentType="newPassword" placeholder="At least 8 characters" control={control} name="password" error={errors.password?.message} />
      <Field label="Confirm password" autoCapitalize="none" secureTextEntry textContentType="newPassword" placeholder="Enter password again" control={control} name="confirmPassword" error={errors.confirmPassword?.message} />
      <ActionButton title="Create account" onPress={submit} disabled={busy} />
      <View style={{ alignItems: "center", gap: 8 }}>
        <Text style={uiStyles.small}>Already have an account?</Text>
        <Link href="/(auth)/login" style={uiStyles.link}>Sign in</Link>
      </View>
    </Page>
  );
}
