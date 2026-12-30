
package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.fos.in.modules.admin.dto.AdminUserResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;

public interface AdminUserService {

	Page<AdminUserResponse> searchUsers(String search, UserRole role, UserStatus status, Pageable pageable);

	AdminUserResponse getUserDetails(Long userId);

	AdminUserResponse updateUserStatus(Long userId, Long adminId, AdminUserStatusRequest request);
}
