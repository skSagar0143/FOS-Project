import Constants from "expo-constants";
import { Platform } from "react-native";

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const defaultBaseUrl = Platform.OS === "android" ? "http://10.0.2.2:8080/api" : "http://localhost:8080/api";
const appExtra = Constants.expoConfig?.extra ?? {};

export const mobileEnv = {
  apiBaseUrl: (configuredBaseUrl || defaultBaseUrl).replace(/\/$/, ""),
  // app.config.js embeds these values in each tenant-specific build.
  tenantId: process.env.EXPO_PUBLIC_TENANT_ID?.trim() || appExtra.tenantId || "ts-kitchen",
  tenantSlug: process.env.EXPO_PUBLIC_TENANT_SLUG?.trim() || appExtra.tenantSlug || "ts-kitchen",
  appName: process.env.EXPO_PUBLIC_APP_NAME?.trim() || appExtra.appName || Constants.expoConfig?.name || "TS Kitchen",
} as const;
