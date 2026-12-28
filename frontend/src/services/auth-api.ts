import { postApi } from "@/services/api";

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

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

/**
 * Keep endpoint paths in one place. The base URL already contains /api.
 * Confirm these paths and payload fields against the Spring Boot Swagger
 * contract before enabling the forms in production.
 */
export const AUTH_API_ENDPOINTS = {
  login: "/auth/login",
  register: "/auth/register",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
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
