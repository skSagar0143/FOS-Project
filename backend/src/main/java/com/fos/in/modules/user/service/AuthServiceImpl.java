package com.fos.in.modules.user.service;

import java.time.LocalDateTime;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.admin.enums.SecurityEventType;
import com.fos.in.modules.admin.service.AdminAuditLogService;
import com.fos.in.modules.admin.service.SecurityEventService;
import com.fos.in.modules.user.config.AuthProperties;
import com.fos.in.modules.user.dto.AuthResponse;
import com.fos.in.modules.user.dto.AuthStatusResponse;
import com.fos.in.modules.user.dto.LoginRequest;
import com.fos.in.modules.user.dto.RegistrationRequest;
import com.fos.in.modules.user.dto.UserResponse;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AuthServiceImpl implements AuthService {

	private final UserService userService;
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final RefreshTokenService refreshTokenService;
	private final AuthProperties authProperties;
	private final AdminAuditLogService adminAuditLogService;
	private final SecurityEventService securityEventService;

	@Override
	public AuthResponse register(RegistrationRequest request) {
		log.info("[AUTH SERVICE] AuthServiceImpl.register() - START");
		UserResponse userResponse = userService.registerUser(request);
		log.info("[AUTH SERVICE] Registration completed. User ID: {}", userResponse.getId());
		log.info("[AUTH SERVICE] AuthServiceImpl.register() - END");
		return AuthResponse.builder().user(userResponse).build();
	}

	@Override
	@Transactional(noRollbackFor = IllegalArgumentException.class)
	public AuthResponse login(LoginRequest request) {
		String identifier = request.getEmail().trim();
		User user = findByIdentifier(identifier)
				.orElseThrow(() -> new IllegalArgumentException("Invalid email/mobile number or password"));
		LocalDateTime now = LocalDateTime.now();

		if (user.getStatus() == UserStatus.LOCKED) {
			if (user.getLockedUntil() == null || user.getLockedUntil().isAfter(now)) {
				logAdminLoginFailure(user, "Login attempted while account was locked");
				throw new IllegalArgumentException("Account is locked. Please contact the administrator.");
			}
			user.setStatus(UserStatus.ACTIVE);
			user.setLockedUntil(null);
			user.setFailedLoginAttempts(0);
		}
		if (user.getStatus() != UserStatus.ACTIVE) {
			logAdminLoginFailure(user, "Login attempted while account was inactive");
			throw new IllegalArgumentException("Account is not active. Please contact the administrator.");
		}
		if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
			int attempts = user.getFailedLoginAttempts() + 1;
			user.setFailedLoginAttempts(attempts);
			if (attempts >= authProperties.getMaxFailedAttempts()) {
				user.setStatus(UserStatus.LOCKED);
				user.setLockedUntil(now.plusMinutes(authProperties.getLockDurationMinutes()));
				userRepository.saveAndFlush(user);
				log.warn("User account locked. User ID: {}", user.getId());
				logAdminLoginFailure(user, "Account locked after repeated failed login attempts");
				if (user.getRole() == UserRole.SUPER_ADMIN) {
					securityEventService.recordEvent(user, SecurityEventType.ADMIN_ACCOUNT_LOCKED,
							"Super Admin account locked after repeated failed login attempts");
				}
				throw new IllegalArgumentException("Too many failed attempts. Account temporarily locked.");
			}
			userRepository.saveAndFlush(user);
			logAdminLoginFailure(user, "Invalid password");
			throw new IllegalArgumentException("Invalid email/mobile number or password");
		}

		// Normalize accounts created by older versions before CUSTOMER became the default role.
		if (user.getRole() == UserRole.USER) {
			user.setRole(UserRole.CUSTOMER);
		}

		String accessToken = jwtService.generateAccessToken(user);
		String refreshToken = refreshTokenService.createRefreshToken(user);
		user.setLastLoginAt(now);
		user.setFailedLoginAttempts(0);
		userRepository.save(user);

		if (user.getRole() == UserRole.SUPER_ADMIN) {
			adminAuditLogService.logForUser(user, AdminAuditAction.ADMIN_LOGIN_SUCCESS,
					AdminAuditTargetType.AUTHENTICATION, user.getId(), "Super Admin logged in successfully");
		}
		return AuthResponse.builder().accessToken(accessToken).refreshToken(refreshToken).tokenType("Bearer")
				.expiresIn(jwtService.getAccessTokenExpirySeconds()).user(toUserResponse(user)).build();
	}

	@Override
	public AuthResponse refreshAccessToken(String rawRefreshToken) {
		User user = refreshTokenService.validateRefreshToken(rawRefreshToken);
		if (user.getStatus() != UserStatus.ACTIVE) {
			throw new IllegalArgumentException("User account is not active");
		}
		String newRefreshToken = refreshTokenService.rotateRefreshToken(rawRefreshToken);
		String newAccessToken = jwtService.generateAccessToken(user);
		return AuthResponse.builder().accessToken(newAccessToken).refreshToken(newRefreshToken).tokenType("Bearer")
				.expiresIn(jwtService.getAccessTokenExpirySeconds()).user(toUserResponse(user)).build();
	}

	@Override
	public void logout(String rawRefreshToken) {
		User user = getAuthenticatedUser();
		refreshTokenService.revokeRefreshToken(rawRefreshToken);
		if (user != null && user.getRole() == UserRole.SUPER_ADMIN) {
			adminAuditLogService.logForUser(user, AdminAuditAction.ADMIN_LOGOUT, AdminAuditTargetType.AUTHENTICATION,
					user.getId(), "Super Admin logged out");
		}
		log.info("User logged out successfully");
	}

	@Override
	@Transactional(readOnly = true)
	public AuthStatusResponse getCurrentUser(String identifier) {
		User user = findByIdentifier(identifier)
				.orElseThrow(() -> new IllegalArgumentException("User not found"));
		return AuthStatusResponse.builder().authenticated(true).userId(user.getId()).email(user.getEmail())
				.role(user.getRole().name()).accountStatus(user.getStatus().name()).build();
	}

	private java.util.Optional<User> findByIdentifier(String identifier) {
		if (identifier == null || identifier.isBlank()) {
			return java.util.Optional.empty();
		}
		String value = identifier.trim();
		if (value.contains("@")) {
			return userRepository.findByEmail(value.toLowerCase());
		}
		return userRepository.findByPhone(value);
	}

	private UserResponse toUserResponse(User user) {
		return UserResponse.builder().id(user.getId()).fullName(user.getFullName()).email(user.getEmail())
				.phone(user.getPhone()).role(user.getRole()).status(user.getStatus())
				.emailVerified(user.getEmailVerified()).phoneVerified(user.getPhoneVerified())
				.createdAt(user.getCreatedAt()).updatedAt(user.getUpdatedAt()).build();
	}

	private void logAdminLoginFailure(User user, String description) {
		if (user.getRole() != UserRole.SUPER_ADMIN) return;
		adminAuditLogService.logForUser(user, AdminAuditAction.ADMIN_LOGIN_FAILED,
				AdminAuditTargetType.AUTHENTICATION, user.getId(), description);
		securityEventService.recordAdminLoginFailure(user);
	}

	private User getAuthenticatedUser() {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		if (authentication == null || !authentication.isAuthenticated()
				|| "anonymousUser".equals(authentication.getPrincipal())) return null;
		return findByIdentifier(authentication.getName()).orElse(null);
	}
}
