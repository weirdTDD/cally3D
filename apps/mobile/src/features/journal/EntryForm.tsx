import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ActionButton, Field, Heading, Notice, Page } from "../../components/ui";
import { useAuth } from "../auth/auth-context";
import { useSaveEntry } from "./queries";

const schema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(120, "Use at most 120 characters."),
  body: z.string().trim().min(1, "Write a note before saving.").max(20_000, "Keep the note under 20,000 characters."),
});
type FormValues = z.infer<typeof schema>;

export function EntryForm({
  entryId,
  initialTitle = "",
  initialBody = "",
}: {
  entryId?: string;
  initialTitle?: string;
  initialBody?: string;
}) {
  const { scope } = useAuth();
  const mutation = useSaveEntry();
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: initialTitle, body: initialBody },
  });

  useEffect(() => {
    reset({ title: initialTitle, body: initialBody });
  }, [initialTitle, initialBody, reset]);

  const save = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({ ...values, id: entryId });
      if (scope && !scope.signal.aborted) router.back();
    } catch {
      // Mutation error is rendered below without discarding the form values.
    }
  });

  return (
    <Page>
      <Heading
        eyebrow="Private by default"
        title={entryId ? "Edit entry" : "New journal entry"}
        subtitle="This note belongs to your personal workspace and will not be shared automatically."
      />
      {mutation.isError ? <Notice error>{mutation.error.message}</Notice> : null}
      <Field label="Title" placeholder="Give this entry a title" maxLength={120} control={control} name="title" error={errors.title?.message} />
      <Field label="Your note" placeholder="Write what you want to remember..." multiline maxLength={20_000} control={control} name="body" error={errors.body?.message} />
      <ActionButton title={entryId ? "Save changes" : "Save entry"} onPress={save} disabled={mutation.isPending} />
    </Page>
  );
}
