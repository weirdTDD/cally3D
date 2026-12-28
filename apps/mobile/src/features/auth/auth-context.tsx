import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { supabase, supabaseConfigError } from "../../lib/supabase";
import { queryClient } from "../../lib/query-client";

export interface SessionScope {
  userId: string;
  version: number;
  signal: AbortSignal;
}

interface AuthState {
  scope: SessionScope | null;
  session: Session | null;
  user: User | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [{ session, scope }, setIdentity] = useState<Pick<AuthState, "session" | "scope">>({
    session: null,
    scope: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restoreVersion, setRestoreVersion] = useState(0);
  const version = useRef(0);

  useEffect(() => {
    let active = true;
    if (supabaseConfigError) {
      setError(supabaseConfigError);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    let receivedEvent = false;
    let current: SessionScope | null = null;
    let controller: AbortController | undefined;

    function applySession(next: Session | null) {
      const userId = next?.user.id;
      if (current?.userId !== userId) {
        // Retire pending work synchronously, even if React batches logout and login.
        controller?.abort();
        queryClient.clear();
        controller = new AbortController();
        current = userId ? { userId, version: ++version.current, signal: controller.signal } : null;
      }
      setIdentity({ session: next, scope: current });
      setError(null);
      setLoading(false);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active || (receivedEvent && event === "INITIAL_SESSION")) return;
      receivedEvent = true;
      applySession(next);
    });

    async function restore() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active || receivedEvent) return;
        if (error) throw error;
        applySession(data.session);
      } catch {
        if (!active || receivedEvent) return;
        setError("Could not restore your session. Check your connection and try again.");
        setLoading(false);
      }
    }
    void restore();

    return () => {
      active = false;
      subscription.unsubscribe();
      controller?.abort();
      if (current) queryClient.clear();
    };
  }, [restoreVersion]);

  const value: AuthState = {
    scope,
    session,
    user: session?.user ?? null,
    loading,
    error,
    retry: () => {
      setLoading(true);
      setError(null);
      setRestoreVersion((version) => version + 1);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
