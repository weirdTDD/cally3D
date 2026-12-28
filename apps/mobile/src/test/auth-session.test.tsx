import { act, renderHook } from "@testing-library/react-native";

import { AuthProvider, useAuth } from "../features/auth/auth-context";
import { queryClient } from "../lib/query-client";

const mockRestore = jest.fn();
let mockEvent: (event: string, next: ReturnType<typeof session> | null) => void;

jest.mock("../lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: () => mockRestore(),
      onAuthStateChange: (listener: typeof mockEvent) => {
        mockEvent = listener;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
    },
  },
}));

function session(id: string) {
  return { user: { id } };
}

function startRestore() {
  let finish!: (value: unknown) => void;
  mockRestore.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  return { result, finish };
}

afterEach(() => queryClient.clear());

it("restores a session when no newer event arrives", async () => {
  const { result, finish } = startRestore();
  await act(async () => finish({ data: { session: session("A") } }));
  expect(result.current.user?.id).toBe("A");
  expect(result.current.loading).toBe(false);
});

it.each(["SIGNED_IN", "SIGNED_OUT"])("ignores late restoration after %s", async (event) => {
  const { result, finish } = startRestore();
  const next = event === "SIGNED_IN" ? session("B") : null;
  act(() => mockEvent(event, next));
  await act(async () => finish({ data: { session: session("A") } }));
  expect(result.current.session).toBe(next);
});

it("ignores an initial session and a restoration failure after login", async () => {
  const { result, finish } = startRestore();
  act(() => mockEvent("SIGNED_IN", session("B")));
  act(() => mockEvent("INITIAL_SESSION", session("A")));
  await act(async () => finish({ error: new Error("stale") }));
  expect(result.current.user?.id).toBe("B");
  expect(result.current.error).toBeNull();
});

it("preserves the cache on token refresh and clears it on account change and logout", () => {
  startRestore();
  act(() => mockEvent("SIGNED_IN", session("A")));
  queryClient.setQueryData(["private"], "A");
  act(() => mockEvent("TOKEN_REFRESHED", session("A")));
  expect(queryClient.getQueryData(["private"])).toBe("A");
  act(() => mockEvent("SIGNED_IN", session("B")));
  expect(queryClient.getQueryData(["private"])).toBeUndefined();
  queryClient.setQueryData(["private"], "B");
  act(() => mockEvent("SIGNED_OUT", null));
  expect(queryClient.getQueryData(["private"])).toBeUndefined();
});
