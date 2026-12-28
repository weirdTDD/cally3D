import { notifyManager, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import type { PropsWithChildren } from "react";

import AppLayout from "../../app/(app)/_layout";
import { AuthProvider } from "../features/auth/auth-context";
import {
  useDeleteEntry,
  useJournalEntries,
  useJournalEntry,
  useSaveEntry,
} from "../features/journal/queries";
import { useBootstrap } from "../features/workspace/queries";
import { queryClient } from "../lib/query-client";

jest.mock("expo-router", () => ({
  router: { back: jest.fn() },
  Redirect: () => null,
  Stack: () => {
    const { EntryForm } = require("../features/journal/EntryForm");
    return <EntryForm />;
  },
}));

jest.mock("../lib/api-client", () => {
  process.env.EXPO_PUBLIC_API_URL = "https://api.example.test";
  return jest.requireActual("../lib/api-client");
});

const mockSession = jest.fn();
let mockEvent: (event: string, next: ReturnType<typeof session> | null) => void;
jest.mock("../lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: () => mockSession(),
      onAuthStateChange: (listener: typeof mockEvent) => {
        mockEvent = listener;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
    },
  },
}));

function session(id: string) {
  return { user: { id }, access_token: "fixture-" + id };
}

function switchTo(id: string | null) {
  const next = id ? session(id) : null;
  mockSession.mockResolvedValue({ data: { session: next } });
  act(() => mockEvent(next ? "SIGNED_IN" : "SIGNED_OUT", next));
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

function wrapper({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

function response(owner: string) {
  return new Response(JSON.stringify({ id: "entry", owner_id: owner }), { status: 200 });
}

notifyManager.setNotifyFunction((notify) => act(notify));

beforeEach(() => {
  mockSession.mockReset().mockReturnValue(new Promise(() => {}));
  jest.spyOn(global, "fetch").mockImplementation(async () => response("B"));
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

it("does not bootstrap or read private records before sign-in", async () => {
  renderHook(() => [useBootstrap(), useJournalEntries(), useJournalEntry("entry")], { wrapper });
  await act(async () => {});
  expect(mockSession).toHaveBeenCalledTimes(1);
  expect(fetch).not.toHaveBeenCalled();
});

it("rejects a save if credential lookup returns a different account", async () => {
  const { result } = renderHook(useSaveEntry, { wrapper });
  switchTo("A");
  const lookup = deferred<unknown>();
  mockSession.mockReturnValueOnce(lookup.promise);
  const save = result.current.mutateAsync({ title: "A", body: "private" });
  await waitFor(() => expect(mockSession).toHaveBeenCalledTimes(2));
  lookup.resolve({ data: { session: session("B") } });
  await expect(save).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});

it.each(["switch", "relogin"])("discards a delayed save after %s", async (mode) => {
  const delayed = deferred<Response>();
  jest.mocked(fetch).mockReturnValueOnce(delayed.promise);
  const { result } = renderHook(useSaveEntry, { wrapper });
  switchTo("A");
  const save = result.current.mutateAsync({ title: "A", body: "private" });
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  if (mode === "relogin") switchTo(null);
  switchTo(mode === "relogin" ? "A" : "B");
  delayed.resolve(response("A"));
  await expect(save).rejects.toThrow();
  expect(queryClient.getQueriesData({})).toEqual([]);
});

it("discards a late delete without invalidating the next account", async () => {
  const delayed = deferred<Response>();
  jest.mocked(fetch).mockReturnValueOnce(delayed.promise);
  const { result } = renderHook(useDeleteEntry, { wrapper });
  switchTo("A");
  const deletion = result.current.mutateAsync("entry");
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  switchTo("B");
  const invalidate = jest.spyOn(queryClient, "invalidateQueries");
  delayed.resolve(new Response(null, { status: 204 }));
  await expect(deletion).rejects.toThrow();
  expect(invalidate).not.toHaveBeenCalled();
});

it("unmounts a private draft on a direct switch and logout", () => {
  render(<AppLayout />, { wrapper });
  switchTo("A");
  fireEvent.changeText(screen.getByLabelText("Your note"), "private");
  switchTo("B");
  expect(screen.getByLabelText("Your note")).toHaveDisplayValue("");
  switchTo(null);
  expect(screen.queryByLabelText("Your note")).toBeNull();
});

it("cancels workspace, list and detail reads and isolates the next account's cache", async () => {
  const delayed = deferred<Response>();
  jest.mocked(fetch)
    .mockReturnValueOnce(delayed.promise)
    .mockReturnValueOnce(delayed.promise)
    .mockReturnValueOnce(delayed.promise);
  const { result } = renderHook(
    () => [useBootstrap(), useJournalEntries(), useJournalEntry("entry")],
    { wrapper },
  );
  switchTo("A");
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
  const signals = jest.mocked(fetch).mock.calls.map(([, init]) => init?.signal);
  const keys = () => queryClient.getQueryCache().getAll().map((query) => query.queryKey);
  expect(keys().every((key) => key.includes("A"))).toBe(true);

  switchTo("B");
  expect(signals.every((signal) => signal?.aborted)).toBe(true);
  await waitFor(() => expect(result.current.every((query) => query.isSuccess)).toBe(true));
  await act(async () => delayed.resolve(response("A")));
  expect(keys()).toHaveLength(3);
  expect(keys().every((key) => key.includes("B"))).toBe(true);
  for (const query of result.current) expect(query.data).toMatchObject({ owner_id: "B" });
});

it("does not navigate after an old form's save finishes", async () => {
  const delayed = deferred<Response>();
  jest.mocked(fetch).mockReturnValueOnce(delayed.promise);
  render(<AppLayout />, { wrapper });
  switchTo("A");
  fireEvent.changeText(screen.getByLabelText("Title"), "Title");
  fireEvent.changeText(screen.getByLabelText("Your note"), "private");
  fireEvent.press(screen.getByRole("button", { name: "Save entry" }));
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  switchTo("B");
  await act(async () => delayed.resolve(response("A")));
  expect(router.back).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Your note")).toHaveDisplayValue("");
});

it("does not repopulate cleared details when the session changes during invalidation", async () => {
  const invalidation = deferred<void>();
  const invalidate = jest.spyOn(queryClient, "invalidateQueries").mockReturnValueOnce(invalidation.promise);
  jest.mocked(fetch).mockResolvedValueOnce(response("A"));
  const { result } = renderHook(useSaveEntry, { wrapper });
  switchTo("A");
  const save = result.current.mutateAsync({ id: "entry", title: "A", body: "edited" });
  await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
  switchTo("B");
  invalidation.resolve();
  await expect(save).rejects.toThrow();
  expect(queryClient.getQueriesData({})).toEqual([]);
});

it("keeps session refreshes usable for a pending save", async () => {
  const delayed = deferred<Response>();
  jest.mocked(fetch).mockReturnValueOnce(delayed.promise);
  const { result } = renderHook(useSaveEntry, { wrapper });
  switchTo("A");
  const save = result.current.mutateAsync({ title: "A", body: "private" });
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  act(() => mockEvent("TOKEN_REFRESHED", session("A")));
  delayed.resolve(response("A"));
  await expect(save).resolves.toMatchObject({ owner_id: "A" });
  expect(queryClient.getQueriesData({})).toEqual([
    [expect.arrayContaining(["A", "entry"]), expect.objectContaining({ owner_id: "A" })],
  ]);
});

it("aborts a pending detail read on logout", async () => {
  const delayed = deferred<Response>();
  jest.mocked(fetch).mockReturnValueOnce(delayed.promise);
  const { result } = renderHook(() => useJournalEntry("entry"), { wrapper });
  switchTo("A");
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  switchTo(null);
  expect(jest.mocked(fetch).mock.calls[0][1]?.signal?.aborted).toBe(true);
  await act(async () => delayed.resolve(response("A")));
  expect(result.current.data).toBeUndefined();
  expect(queryClient.getQueriesData({}).every(([, value]) => value === undefined)).toBe(true);
});
