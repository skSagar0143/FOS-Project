import { create } from "zustand";

export interface AuthUser {
  id: number;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  role: string;
  status?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  deliveryAvailable?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  isSessionReady: boolean;
  setSession: (response: AuthResponse) => void;
  setUser: (user: AuthUser) => void;
  clearSession: () => void;
  markSessionReady: () => void;
}

const REFRESH_TOKEN_KEY = "fos.refresh-token";

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  user: null,
  isSessionReady: false,
  setSession: (response) => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
    }
    set({
      accessToken: response.accessToken,
      user: response.user,
      isSessionReady: true,
    });
  },
  setUser: (user) => set({ user }),
  clearSession: () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
    set({ accessToken: null, user: null, isSessionReady: true });
  },
  markSessionReady: () => set({ isSessionReady: true }),
}));
