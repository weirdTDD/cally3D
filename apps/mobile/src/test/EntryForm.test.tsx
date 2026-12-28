import { notifyManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ComponentProps } from "react";

import { EntryForm } from "../features/journal/EntryForm";
import { apiRequest } from "../lib/api-client";

jest.mock("../lib/api-client", () => ({ apiRequest: jest.fn() }));
jest.mock("expo-router", () => ({ router: { back: jest.fn() } }));

const mockScope = { userId: "A", version: 1, signal: new AbortController().signal };
jest.mock("../features/auth/auth-context", () => ({ useAuth: () => ({ scope: mockScope }) }));

const save = jest.mocked(apiRequest);

// React Query delivers mutation notifications outside the press event.
notifyManager.setNotifyFunction((notify) => act(notify));

function renderForm(props: ComponentProps<typeof EntryForm> = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  render(
    <QueryClientProvider client={client}>
      <EntryForm {...props} />
    </QueryClientProvider>,
  );
}

function submit(title = "Site visit", body = "Checked the entrance.") {
  fireEvent.changeText(screen.getByLabelText("Title"), title);
  fireEvent.changeText(screen.getByLabelText("Your note"), body);
  fireEvent.press(screen.getByRole("button", { name: "Save entry" }));
}

describe("EntryForm", () => {
  it.each([
    ["empty title", "", "Note", "Add a title."],
    ["empty note", "Title", "", "Write a note before saving."],
    ["whitespace-only note", "Title", "   ", "Write a note before saving."],
  ])("rejects input with %s before saving", async (_, title, body, message) => {
    renderForm();
    submit(title, body);

    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(save).not.toHaveBeenCalled();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("submits the trimmed title and note exactly once", async () => {
    save.mockResolvedValueOnce({ id: "new" });
    renderForm();
    submit("  Site visit ", " Checked the entrance.  ");

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("/api/v1/journal-entries", mockScope, {
      method: "POST",
      body: JSON.stringify({ title: "Site visit", body: "Checked the entrance." }),
    });
  });

  it("returns to the previous screen after a successful save", async () => {
    save.mockResolvedValueOnce({ id: "new" });
    renderForm();
    submit();

    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
  });

  it("shows the error and keeps both fields available for retry", async () => {
    save.mockRejectedValueOnce(new Error("Save failed"));
    renderForm();
    submit();

    expect(await screen.findByText("Save failed")).toBeOnTheScreen();
    expect(screen.getByLabelText("Title")).toHaveDisplayValue("Site visit");
    expect(screen.getByLabelText("Your note")).toHaveDisplayValue("Checked the entrance.");
    expect(screen.getByRole("button", { name: "Save entry" })).toBeEnabled();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("disables the button and stays on the form while saving", async () => {
    let finishSave!: (value: { id: string }) => void;
    const pending = new Promise<{ id: string }>((resolve) => {
      finishSave = resolve;
    });
    save.mockReturnValueOnce(pending);
    renderForm();
    submit();

    await waitFor(() => expect(screen.getByRole("button")).toBeDisabled());
    expect(router.back).not.toHaveBeenCalled();
    finishSave({ id: "new" });
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
  });

  it("preloads the existing entry for editing", () => {
    renderForm({ entryId: "existing", initialTitle: "Day one", initialBody: "Arrived." });

    expect(screen.getByLabelText("Title")).toHaveDisplayValue("Day one");
    expect(screen.getByLabelText("Your note")).toHaveDisplayValue("Arrived.");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });
});
