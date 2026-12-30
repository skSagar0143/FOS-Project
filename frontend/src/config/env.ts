const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

export const env = {
  apiBaseUrl: apiBaseUrl || "http://localhost:8080/api",
  appUrl: process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
  tenantId: process.env.NEXT_PUBLIC_TENANT_ID?.trim() || "ts-kitchen",
} as const;
