import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AuthUserResponse } from "../../../shared/routes";
import { apiRequest, ApiError } from "@/lib/api";

export function useAuth(options?: { redirectOnGuest?: boolean }) {
  const query = useQuery({
    queryKey: ["auth-user"],
    queryFn: () => apiRequest<AuthUserResponse>("/api/auth/user"),
  });

  useEffect(() => {
    if (!options?.redirectOnGuest) return;
    if (query.isLoading) return;

    const user = query.data?.user;
    const unauthorized = query.error instanceof ApiError && query.error.status === 401;

    if ((!user && !query.isError) || unauthorized) {
      window.location.href = "/api/login";
    }
  }, [options?.redirectOnGuest, query.data?.user, query.error, query.isError, query.isLoading]);

  return {
    ...query,
    user: query.data?.user ?? null,
    isAuthenticated: query.data?.isAuthenticated ?? false,
  };
}
