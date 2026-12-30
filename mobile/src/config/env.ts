import { Platform } from "react-native";

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const defaultBaseUrl = Platform.OS === "android" ? "http://10.0.2.2:8080/api" : "http://localhost:8080/api";

export const mobileEnv = {
  apiBaseUrl: (configuredBaseUrl || defaultBaseUrl).replace(/\/$/, ""),
  appName: "TS Kitchen",
};
