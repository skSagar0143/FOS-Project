import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { mobileEnv } from "@/config/env";
import { readStoredRefreshToken, useAuthStore } from "@/stores/auth-store";
import type { AuthResponse, RefreshPayload } from "@/types/auth";

export const apiClient = axios.create({
  baseURL: mobileEnv.apiBaseUrl,
  timeout: 25_000,
  headers: { Accept: "application/json", "X-Tenant-ID": mobileEnv.tenantId },
});

let refreshInFlight: Promise<string | null> | null = null;

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.headers["X-Tenant-ID"] = mobileEnv.tenantId;
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await readStoredRefreshToken();
      if (!refreshToken) return null;
      try {
        const response = await axios.post<AuthResponse>(
          `${mobileEnv.apiBaseUrl}/auth/refresh`,
          { refreshToken } satisfies RefreshPayload,
          { timeout: 25_000, headers: { "X-Tenant-ID": mobileEnv.tenantId } },
        );
        await useAuthStore.getState().setSession(response.data);
        return response.data.accessToken;
      } catch {
        await useAuthStore.getState().clearSession();
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (error.response?.status !== 401 || !original || original._retry || original.url?.includes("/auth/")) {
      return Promise.reject(error);
    }
    original._retry = true;
    const newToken = await refreshAccessToken();
    if (!newToken) return Promise.reject(error);
    original.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(original);
  },
);

export async function restoreSession(): Promise<boolean> {
  const token = await refreshAccessToken();
  return Boolean(token);
}

export async function logoutApiSession(): Promise<void> {
  const refreshToken = await readStoredRefreshToken();
  if (refreshToken) {
    try {
      await axios.post(`${mobileEnv.apiBaseUrl}/auth/logout`, { refreshToken }, {
        timeout: 10_000,
        headers: { "X-Tenant-ID": mobileEnv.tenantId },
      });
    } catch {
      // Local credentials must still be cleared if the server cannot be reached.
    }
  }
  await useAuthStore.getState().clearSession();
}

export async function getApi<T>(path: string): Promise<T> {
  return (await apiClient.get<T>(path)).data;
}
export async function postApi<T, P = unknown>(path: string, payload?: P): Promise<T> {
  return (await apiClient.post<T>(path, payload)).data;
}
export async function putApi<T, P = unknown>(path: string, payload?: P): Promise<T> {
  return (await apiClient.put<T>(path, payload)).data;
}
export async function patchApi<T, P = unknown>(path: string, payload?: P): Promise<T> {
  return (await apiClient.patch<T>(path, payload)).data;
}
export async function deleteApi<T>(path: string): Promise<T> {
  return (await apiClient.delete<T>(path)).data;
}

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}
