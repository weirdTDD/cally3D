import { act, renderHook } from "@testing-library/react-native";

const projectUrl = "https://project.example.test";
const publicKey = "test-public-key";
const auth = { getSession: jest.fn(), onAuthStateChange: jest.fn() };
interface TestStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const createClient = jest.fn(
  (_url: string, _key: string, _options: { auth: { storage?: TestStorage } }) => ({ auth }),
);
const secureStore = {
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
};

function loadConfig(url?: string, key?: string, platform = "ios") {
  const env: NodeJS.ProcessEnv = { NODE_ENV: "test" };
  if (url !== undefined) env.EXPO_PUBLIC_SUPABASE_URL = url;
  if (key !== undefined) env.EXPO_PUBLIC_SUPABASE_ANON_KEY = key;
  jest.replaceProperty(process, "env", env);

  jest.doMock("react-native", () => ({ Platform: { OS: platform }, NativeModules: {} }));
  jest.doMock("expo-secure-store", () => secureStore);
  jest.doMock("@supabase/supabase-js", () => ({ createClient }));
  let config!: typeof import("../lib/supabase");
  jest.isolateModules(() => {
    config = require("../lib/supabase");
  });
  return config;
}

afterEach(() => jest.restoreAllMocks());

describe("Supabase configuration", () => {
  it.each([
    ["missing URL", undefined, publicKey],
    ["missing key", projectUrl, undefined],
    ["empty URL", "", publicKey],
    ["empty key", projectUrl, ""],
    ["blank URL", "  ", publicKey],
    ["blank key", projectUrl, " \t "],
    ["missing scheme", "project.example.test", publicKey],
    ["missing slashes", "https:project.example.test", publicKey],
    ["extra slash", "https:///project.example.test", publicKey],
    ["embedded user info", "https://user@project.example.test", publicKey],
    ["missing host", "https://", publicKey],
    ["invalid host", "https://bad host", publicKey],
    ["invalid port", "http://localhost:99999", publicKey],
    ["unsupported protocol", "ftp://project.example.test", publicKey],
  ])("reports %s without creating an auth client", (_, url, key) => {
    const { supabaseConfigError } = loadConfig(url, key);

    expect(supabaseConfigError).toContain("EXPO_PUBLIC_SUPABASE_URL");
    expect(supabaseConfigError).toContain("EXPO_PUBLIC_SUPABASE_ANON_KEY");
    expect(supabaseConfigError).toContain("apps/mobile/.env");
    expect(createClient).not.toHaveBeenCalled();
  });

  it("keeps the setup error visible on retry without starting authentication", () => {
    const config = loadConfig("invalid", publicKey);
    jest.doMock("../lib/supabase", () => config);
    const { AuthProvider, useAuth } = jest.requireActual<typeof import("../features/auth/auth-context")>(
      "../features/auth/auth-context",
    );
    jest.dontMock("../lib/supabase");

    const { result } = renderHook(useAuth, { wrapper: AuthProvider });
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toContain("restart Expo");
    act(() => result.current.retry());
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(config.supabaseConfigError);
    expect(auth.getSession).not.toHaveBeenCalled();
    expect(auth.onAuthStateChange).not.toHaveBeenCalled();
    expect(createClient).not.toHaveBeenCalled();
  });

  it("trims valid settings and leaves web storage to the SDK", () => {
    const { supabase, supabaseConfigError } = loadConfig(` ${projectUrl} `, ` ${publicKey} `, "web");

    expect(supabaseConfigError).toBeNull();
    expect(supabase.auth).toBe(auth);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith(projectUrl, publicKey, {
      auth: {
        storage: undefined,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  });

  it.each(["ios", "android"])("accepts local HTTP and uses SecureStore on %s", async (platform) => {
    const url = "http://127.0.0.1:54321";
    const { supabaseConfigError } = loadConfig(url, publicKey, platform);
    expect(supabaseConfigError).toBeNull();
    expect(createClient).toHaveBeenCalledWith(url, publicKey, expect.any(Object));
    const { storage } = createClient.mock.calls[0][2].auth;
    if (!storage) throw new Error("Missing native storage");
    await storage.setItem("session", "fixture");
    await storage.getItem("session");
    await storage.removeItem("session");
    expect(secureStore.setItemAsync).toHaveBeenCalledWith("session", "fixture");
    expect(secureStore.getItemAsync).toHaveBeenCalledWith("session");
    expect(secureStore.deleteItemAsync).toHaveBeenCalledWith("session");
  });
});
