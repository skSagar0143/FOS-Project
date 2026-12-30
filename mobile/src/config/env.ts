import { Platform } from "react-native";

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const defaultBaseUrl = Platform.OS === "android" ? "http://10.0.2.2:8080/api" : "http://localhost:8080/api";

export const mobileEnv = {
  apiBaseUrl: (configuredBaseUrl || defaultBaseUrl).replace(/\/$/, ""),
  tenantId: process.env.EXPO_PUBLIC_TENANT_ID?.trim() || "ts-kitchen",
  tenantSlug: process.env.EXPO_PUBLIC_TENANT_SLUG?.trim() || "ts-kitchen",
  appName: process.env.EXPO_PUBLIC_APP_NAME?.trim() || "TS Kitchen",
} as const;
