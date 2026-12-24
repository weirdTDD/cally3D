import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "../../lib/api-client";
import type { BootstrapResponse } from "../../types/api";

export function useBootstrap() {
  return useQuery({
    queryKey: ["workspace", "bootstrap"],
    queryFn: () => apiRequest<BootstrapResponse>("/api/v1/me/bootstrap", { method: "POST" }),
  });
}
