import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "../../lib/api-client";
import type { BootstrapResponse } from "../../types/api";
import { useAuth } from "../auth/auth-context";

export function useBootstrap() {
  const { scope } = useAuth();
  return useQuery({
    queryKey: ["workspace", scope?.userId, scope?.version, "bootstrap"],
    enabled: Boolean(scope),
    queryFn: ({ signal }) =>
      apiRequest<BootstrapResponse>("/api/v1/me/bootstrap", scope, { method: "POST", signal }),
  });
}
