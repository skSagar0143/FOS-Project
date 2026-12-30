const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();

export const mobileEnv = {
  apiBaseUrl: (configuredBaseUrl || "http://10.0.2.2:8080/api").replace(/\/$/, ""),
  appName: "TS Kitchen",
};