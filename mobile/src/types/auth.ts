export type UserRole =
  | "CUSTOMER"
  | "SUPER_ADMIN"
  | "KITCHEN_OWNER"
  | "KITCHEN_MANAGER"
  | "KITCHEN_STAFF"
  | "DELIVERY_PERSON";

export interface AuthUser {
  id: number;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole | string;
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

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RefreshPayload {
  refreshToken: string;
}

export interface AuthStatusResponse {
  authenticated: boolean;
  userId: number;
  email?: string | null;
  role: UserRole | string;
  accountStatus?: string;
}