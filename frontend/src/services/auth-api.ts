import { getApi, postApi } from "@/services/api";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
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
  login<TResponse = unknown>(payload: LoginRequest): Promise<TResponse> {
    return postApi<TResponse, LoginRequest>(
      AUTH_API_ENDPOINTS.login,
      payload,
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

  refresh<TResponse = unknown>(
    payload: RefreshTokenRequest,
  ): Promise<TResponse> {
    return postApi<TResponse, RefreshTokenRequest>(
      AUTH_API_ENDPOINTS.refresh,
      payload,
    );
  },

  logout<TResponse = unknown, TPayload = unknown>(
    payload?: TPayload,
  ): Promise<TResponse> {
    return postApi<TResponse, TPayload>(
      AUTH_API_ENDPOINTS.logout,
      payload,
    );
  },

  getCurrentUser<TResponse = unknown>(): Promise<TResponse> {
    return getApi<TResponse>(AUTH_API_ENDPOINTS.me);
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
