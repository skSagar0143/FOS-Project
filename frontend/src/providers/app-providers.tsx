"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "@/providers/theme-provider";
import { SettingsSync } from "@/providers/settings-sync";
import { QueryProvider } from "@/providers/query-provider";
import { AuthSessionProvider } from "@/providers/auth-session-provider";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <QueryProvider>
        <AuthSessionProvider>
          <SettingsSync />
          {children}
        </AuthSessionProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
