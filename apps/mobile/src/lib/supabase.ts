import "react-native-url-polyfill/auto";

import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";

function isProjectUrl(value: string): boolean {
  // URL alone accepts some malformed inputs such as https:example.com.
  if (!/^https?:\/\/[^/\\]/i.test(value) || /[\s\\]/.test(value)) return false;

  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

const setupMessage =
  "Set EXPO_PUBLIC_SUPABASE_URL to a valid HTTP or HTTPS URL and provide " +
  "EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env. Then restart Expo.";

export const supabaseConfigError =
  isProjectUrl(supabaseUrl) && supabaseAnonKey ? null : setupMessage;

const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

const client = supabaseConfigError
  ? null
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: Platform.OS === "web" ? undefined : secureStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });

// AuthProvider displays the configuration error before any consumer needs auth.
export const supabase = {
  get auth() {
    if (!client) throw new Error(setupMessage);
    return client.auth;
  },
};
