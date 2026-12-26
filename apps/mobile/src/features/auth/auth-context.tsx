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

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restoreVersion, setRestoreVersion] = useState(0);
  const activeUserId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    if (supabaseConfigError) {
      setError(supabaseConfigError);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const nextUserId = nextSession?.user.id ?? null;
      if (activeUserId.current !== nextUserId) queryClient.clear();
      activeUserId.current = nextUserId;
      setSession(nextSession);
      setError(null);
      setLoading(false);
    });

    void supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setError("Could not restore your session. Check your connection and try again.");
          return;
        }
        const nextUserId = data.session?.user.id ?? null;
        if (activeUserId.current !== nextUserId) queryClient.clear();
        activeUserId.current = nextUserId;
        setSession(data.session);
      })
      .catch(() => {
        if (active) setError("Could not restore your session. Check your connection and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [restoreVersion]);

  const value: AuthState = {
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
