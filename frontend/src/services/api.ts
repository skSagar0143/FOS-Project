import axios, {
  type AxiosRequestConfig,
  type AxiosResponse,
} from "axios";
import { env } from "@/config/env";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Shared API client. Browser requests deliberately do not pin a tenant ID:
 * the backend resolves the restaurant from the incoming website Origin/Host.
 * Native apps use their build-time X-Tenant-ID because they have no browser Origin.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  withCredentials: true,
  headers: { Accept: "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  // Never attach NEXT_PUBLIC_TENANT_ID here: a shared web build must be
  // routed by the restaurant subdomain, not a global environment variable.
  delete config.headers["X-Tenant-ID"];
  return config;
});

function getResponseData<T>(response: AxiosResponse<T>): T {
  return response.data;
}

export async function getApi<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return getResponseData(await apiClient.get<T>(url, config));
}

export async function postApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  return getResponseData(await apiClient.post<T>(url, payload, config));
}

export async function putApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  return getResponseData(await apiClient.put<T>(url, payload, config));
}

export async function patchApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  return getResponseData(await apiClient.patch<T>(url, payload, config));
}

export async function deleteApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  return getResponseData(await apiClient.delete<T>(url, { ...config, data: payload }));
}
