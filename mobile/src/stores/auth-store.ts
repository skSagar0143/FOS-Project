import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import type { AuthResponse, AuthUser } from "@/types/auth";

const ACCESS_TOKEN_KEY = "ts-kitchen.access-token";
const REFRESH_TOKEN_KEY = "ts-kitchen.refresh-token";

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  isHydrated: boolean;
  isBusy: boolean;
  hydrate: () => Promise<void>;
  setSession: (session: AuthResponse) => Promise<void>;
  setUser: (user: AuthUser) => Promise<void>;
  clearSession: () => Promise<void>;
  setBusy: (busy: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isHydrated: false,
  isBusy: false,

  hydrate: async () => {
    try {
      const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
      const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
      const rawUser = await SecureStore.getItemAsync("ts-kitchen.user");
      let user: AuthUser | null = null;
      if (rawUser) {
        try { user = JSON.parse(rawUser) as AuthUser; } catch { user = null; }
      }
      set({ accessToken: refreshToken ? accessToken : null, user, isHydrated: true });
    } catch {
      set({ accessToken: null, isHydrated: true });
    }
  },

  setSession: async (session) => {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, session.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, session.refreshToken),
      SecureStore.setItemAsync("ts-kitchen.user", JSON.stringify(session.user)),
    ]);
    set({ accessToken: session.accessToken, user: session.user, isHydrated: true });
  },

  setUser: async (user) => {
    await SecureStore.setItemAsync("ts-kitchen.user", JSON.stringify(user));
    set({ user });
  },

  clearSession: async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync("ts-kitchen.user"),
    ]);
    set({ accessToken: null, user: null, isHydrated: true });
  },

  setBusy: (isBusy) => set({ isBusy }),
}));

export async function readStoredRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function readStoredUser(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync("ts-kitchen.user");
  if (!raw) return null;
  try { return JSON.parse(raw) as AuthUser; } catch { return null; }
}
