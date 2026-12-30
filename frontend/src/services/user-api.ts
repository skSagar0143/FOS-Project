import { getApi, patchApi, postApi } from "@/services/api";
import type { AuthUser } from "@/stores/auth-store";

export interface UserProfileUpdateRequest {
  fullName?: string;
  email?: string | null;
  phone?: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export const userApi = {
  getMyProfile(): Promise<AuthUser> {
    return getApi<AuthUser>("/users/me");
  },
  updateMyProfile(payload: UserProfileUpdateRequest): Promise<AuthUser> {
    return patchApi<AuthUser, UserProfileUpdateRequest>("/users/me", payload);
  },
  changePassword(payload: ChangePasswordRequest): Promise<void> {
    return postApi<void, ChangePasswordRequest>("/users/me/change-password", payload);
  },
};
