import type { SessionScope } from "../features/auth/auth-context";
import { supabase } from "./supabase";

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: string,
  scope: SessionScope | null,
  init: RequestInit = {},
): Promise<T> {
  if (!scope || scope.signal.aborted) {
    throw new ApiError("Sign in to continue.", 401, "authentication_required");
  }
  function checkSession() {
    if (scope?.signal.aborted || init.signal?.aborted) {
      throw new ApiError("Session changed.", 401, "session_changed");
    }
  }
  if (!apiUrl) {
    throw new Error("Set EXPO_PUBLIC_API_URL to the FastAPI server URL.");
  }
  const { data, error } = await supabase.auth.getSession();
  checkSession();
  if (error) {
    throw new ApiError("Could not restore your sign-in session.", 401, "session_error");
  }
  if (!data.session?.access_token) {
    throw new ApiError("Sign in to continue.", 401, "authentication_required");
  }

  if (data.session.user.id !== scope.userId) {
    throw new ApiError("Session changed.", 401, "session_changed");
  }

  const response = await fetch(`${apiUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    signal: init.signal ?? scope.signal,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init.headers,
      Authorization: `Bearer ${data.session.access_token}`,
    },
  });

  checkSession();
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    checkSession();
    const errorBody =
      typeof body === "object" && body !== null && "error" in body
        ? (body as { error?: { message?: string; code?: string } }).error
        : undefined;
    throw new ApiError(
      errorBody?.message ?? "The request could not be completed.",
      response.status,
      errorBody?.code,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }
  const body = await response.json();
  checkSession();
  return body as T;
}
