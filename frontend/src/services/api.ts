import axios, {
  type AxiosRequestConfig,
  type AxiosResponse,
} from "axios";
import { env } from "@/config/env";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Shared Axios client for all FoodOrderSystem backend requests.
 * Tenant identity is a routing hint; the backend must validate it against
 * its tenant registry and the authenticated token.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    ...(env.tenantId ? { "X-Tenant-ID": env.tenantId } : {}),
  },
});

apiClient.interceptors.request.use((config) => {
  if (env.tenantId) {
    config.headers["X-Tenant-ID"] = env.tenantId;
  } else {
    delete config.headers["X-Tenant-ID"];
  }
  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

function getResponseData<T>(response: AxiosResponse<T>): T {
  return response.data;
}

export async function getApi<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await apiClient.get<T>(url, config);
  return getResponseData(response);
}

export async function postApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  const response = await apiClient.post<T>(url, payload, config);
  return getResponseData(response);
}

export async function putApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  const response = await apiClient.put<T>(url, payload, config);
  return getResponseData(response);
}

export async function patchApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  const response = await apiClient.patch<T>(url, payload, config);
  return getResponseData(response);
}

export async function deleteApi<T, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig<TPayload>,
): Promise<T> {
  const response = await apiClient.delete<T>(url, {
    ...config,
    data: payload,
  });
  return getResponseData(response);
}
