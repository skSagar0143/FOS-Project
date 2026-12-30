import { getApi, postApi } from "@/services/api";
import type { AuthResponse } from "@/stores/auth-store";

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email?: string | null;
  phone?: string | null;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  identifier: string;
}

export interface ResetPasswordRequest {
  identifier: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

export interface AuthStatusResponse {
  authenticated: boolean;
  userId: number;
  email?: string | null;
  role: string;
  accountStatus: string;
}

/**
 * The configured base URL already ends in /api, so these paths must not
 * repeat the /api prefix.
 */
export const AUTH_API_ENDPOINTS = {
  register: "/auth/register",
  refresh: "/auth/refresh",
  logout: "/auth/logout",
  login: "/auth/login",
  me: "/auth/me",
  resetPassword: "/auth/password/reset",
  forgotPassword: "/auth/password/forgot",
} as const;

export const authApi = {
  login(payload: LoginRequest): Promise<AuthResponse> {
    // The current backend LoginRequest DTO names this field "email".
    // It can carry either an email address or a mobile number.
    return postApi<AuthResponse, { email: string; password: string }>(
      AUTH_API_ENDPOINTS.login,
      { email: payload.identifier, password: payload.password },
    );
  },

  register<TResponse = unknown>(
    payload: RegisterRequest,
  ): Promise<TResponse> {
    return postApi<TResponse, RegisterRequest>(
      AUTH_API_ENDPOINTS.register,
      payload,
    );
  },

  refresh(payload: RefreshTokenRequest): Promise<AuthResponse> {
    return postApi<AuthResponse, RefreshTokenRequest>(
      AUTH_API_ENDPOINTS.refresh,
      payload,
    );
  },

  logout<TResponse = unknown>(
    payload: RefreshTokenRequest,
  ): Promise<TResponse> {
    return postApi<TResponse, RefreshTokenRequest>(
      AUTH_API_ENDPOINTS.logout,
      payload,
    );
  },

  getCurrentUser(): Promise<AuthStatusResponse> {
    return getApi<AuthStatusResponse>(AUTH_API_ENDPOINTS.me);
  },

  forgotPassword<TResponse = unknown>(
    payload: ForgotPasswordRequest,
  ): Promise<TResponse> {
    return postApi<TResponse, ForgotPasswordRequest>(
      AUTH_API_ENDPOINTS.forgotPassword,
      payload,
    );
  },

  resetPassword<TResponse = unknown>(
    payload: ResetPasswordRequest,
  ): Promise<TResponse> {
    return postApi<TResponse, ResetPasswordRequest>(
      AUTH_API_ENDPOINTS.resetPassword,
      payload,
    );
  },
};
