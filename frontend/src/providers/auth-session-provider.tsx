"use client";

import { useEffect, type ReactNode } from "react";
import { authApi } from "@/services/auth-api";
import { getStoredRefreshToken, useAuthStore } from "@/stores/auth-store";

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const markSessionReady = useAuthStore((state) => state.markSessionReady);

  useEffect(() => {
    let active = true;
    const refreshToken = getStoredRefreshToken();

    if (!refreshToken) {
      markSessionReady();
      return () => {
        active = false;
      };
    }

    authApi.refresh({ refreshToken })
      .then((response) => {
        if (active && response.accessToken && response.refreshToken && response.user) {
          setSession(response);
        } else if (active) {
          clearSession();
        }
      })
      .catch(() => {
        if (active) clearSession();
      });

    return () => {
      active = false;
    };
  }, [clearSession, markSessionReady, setSession]);

  return children;
}
