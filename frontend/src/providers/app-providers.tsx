"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "@/providers/theme-provider";
import { SettingsSync } from "@/providers/settings-sync";
import { GlobalAppearanceSettings } from "@/components/common/global-appearance-settings";
import { QueryProvider } from "@/providers/query-provider";
import { AuthSessionProvider } from "@/providers/auth-session-provider";
import { ToastProvider } from "@/providers/toast-provider";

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
        <ToastProvider>
          <AuthSessionProvider>
            <SettingsSync />
            <GlobalAppearanceSettings />
            {children}
          </AuthSessionProvider>
        </ToastProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
