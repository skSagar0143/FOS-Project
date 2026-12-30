package com.fos.in.modules.admin.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.AdminUserResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.admin.enums.SecurityEventType;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;
import com.fos.in.modules.user.service.RefreshTokenService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AdminUserServiceImpl implements AdminUserService {

	private final UserRepository userRepository;
	private final RefreshTokenService refreshTokenService;
	private final AdminAuditLogService adminAuditLogService;
	private final SecurityEventService securityEventService;

	@Override
	@Transactional(readOnly = true)
	public Page<AdminUserResponse> searchUsers(String search, UserRole role, UserStatus status, Pageable pageable) {

		if (search != null) {
			search = search.trim();

			if (search.isEmpty()) {
				search = null;
			}

			if (search != null && search.length() > 150) {
				throw new IllegalArgumentException("Search cannot exceed 150 characters");
			}
		}

		return userRepository.searchAdminUsers(search, role, status, pageable).map(this::toResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public AdminUserResponse getUserDetails(Long userId) {

		User user = getUserOrThrow(userId);

		return toResponse(user);
	}

	@Override
	public AdminUserResponse updateUserStatus(Long userId, Long adminId, AdminUserStatusRequest request) {

		if (request == null || request.getStatus() == null) {
			throw new IllegalArgumentException("User status is required");
		}

		User user = getUserOrThrow(userId);

		if (user.getRole() == UserRole.SUPER_ADMIN) {
			throw new AccessDeniedException("Super Admin accounts cannot be modified through user management");
		}

		if (user.getId().equals(adminId) && request.getStatus() != UserStatus.ACTIVE) {
			throw new IllegalArgumentException("You cannot disable your own admin account");
		}

		UserStatus newStatus = request.getStatus();

		if (newStatus != UserStatus.ACTIVE && newStatus != UserStatus.DISABLED) {
			throw new IllegalArgumentException("Admin can only activate or disable user accounts");
		}

		if (user.getStatus() == newStatus) {
			return toResponse(user);
		}

		user.setStatus(newStatus);

		if (newStatus == UserStatus.ACTIVE) {
			user.setFailedLoginAttempts(0);
			user.setLockedUntil(null);
		}

		User updatedUser = userRepository.save(user);

		if (newStatus == UserStatus.DISABLED) {
			refreshTokenService.revokeAllUserTokens(updatedUser);
		}
		if (user.getRole() == UserRole.SUPER_ADMIN && user.getStatus() == UserStatus.DISABLED) {

			securityEventService.recordEvent(user, SecurityEventType.ADMIN_ACCOUNT_DISABLED,
					"Super Admin account disabled");
		}
		adminAuditLogService.log(AdminAuditAction.USER_STATUS_UPDATED, AdminAuditTargetType.USER, user.getId(),
				"User status changed to " + user.getStatus());
		log.info("Admin updated user status. userId={}, adminId={}, status={}", userId, adminId, newStatus);

		return toResponse(updatedUser);
	}

	private User getUserOrThrow(Long userId) {

		if (userId == null) {
			throw new IllegalArgumentException("User ID is required");
		}

		return userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));
	}

	private AdminUserResponse toResponse(User user) {

		return AdminUserResponse.builder().id(user.getId()).fullName(user.getFullName()).email(user.getEmail())
				.phone(user.getPhone()).role(user.getRole()).status(user.getStatus())
				.emailVerified(user.getEmailVerified()).phoneVerified(user.getPhoneVerified())
				.lastLoginAt(user.getLastLoginAt()).createdAt(user.getCreatedAt()).build();
	}
}
