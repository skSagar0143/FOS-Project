package com.fos.in.modules.user.service;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.service.PlatformSettingsService;
import com.fos.in.modules.user.dto.ChangePasswordRequest;
import com.fos.in.modules.user.dto.RegistrationRequest;
import com.fos.in.modules.user.dto.StaffRegistrationRequest;
import com.fos.in.modules.user.dto.UserProfileUpdateRequest;
import com.fos.in.modules.user.dto.UserResponse;
import com.fos.in.modules.user.dto.UserStatusUpdateRequest;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.mapper.UserMapper;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserServiceImpl implements UserService {

	private final UserRepository userRepository;
	private final UserMapper userMapper;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenService refreshTokenService;
	private final PlatformSettingsService platformSettingsService;

	@Override
	public UserResponse registerUser(RegistrationRequest request) {
		log.info("[USER SERVICE] UserServiceImpl.registerUser() - START");
		if (!platformSettingsService.isCustomerRegistrationEnabled()) {
			throw new IllegalStateException("Customer registration is temporarily disabled");
		}
		String email = normalizeEmail(request.getEmail());
		String phone = normalizePhone(request.getPhone());
		if (email == null && phone == null) throw new IllegalArgumentException("Email or phone number is required");
		if (email != null && userRepository.existsByEmail(email)) throw new IllegalArgumentException("Email is already registered");
		if (phone != null && userRepository.existsByPhone(phone)) throw new IllegalArgumentException("Phone number is already registered");

		User user = User.builder().fullName(request.getFullName().trim()).email(email).phone(phone)
				.passwordHash(passwordEncoder.encode(request.getPassword())).role(UserRole.CUSTOMER)
				.status(UserStatus.ACTIVE).emailVerified(false).phoneVerified(false).failedLoginAttempts(0).build();
		User savedUser = userRepository.save(user);
		log.info("[USER SERVICE] Registration successful. User ID: {}, Role: {}, Status: {}",
				savedUser.getId(), savedUser.getRole(), savedUser.getStatus());
		log.info("[USER SERVICE] UserServiceImpl.registerUser() - END");
		return userMapper.toResponse(savedUser);
	}

	@Override
	@Transactional(readOnly = true)
	public UserResponse getUserById(Long id) {
		User user = userRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + id));
		if (!isKitchenStaffRole(user.getRole())) {
			throw new IllegalArgumentException("User not found in kitchen staff");
		}
		return userMapper.toResponse(user);
	}

	@Override
	@Transactional(readOnly = true)
	public List<UserResponse> getAllUsers() {
		return userRepository.findAll().stream()
				.filter(user -> isKitchenStaffRole(user.getRole()))
				.map(userMapper::toResponse).toList();
	}

	@Override
	public UserResponse createStaff(StaffRegistrationRequest request) {
		String email = normalizeEmail(request.getEmail());
		String phone = normalizePhone(request.getPhone());
		if (email != null && userRepository.existsByEmail(email)) throw new IllegalArgumentException("Email already registered");
		if (phone != null && userRepository.existsByPhone(phone)) throw new IllegalArgumentException("Phone number already registered");
		UserRole role;
		try {
			role = UserRole.valueOf(request.getRole().trim().toUpperCase());
		} catch (IllegalArgumentException ex) {
			throw new IllegalArgumentException("Invalid staff role");
		}
		if (role != UserRole.KITCHEN_MANAGER && role != UserRole.KITCHEN_STAFF && role != UserRole.DELIVERY_PERSON) {
			throw new IllegalArgumentException("You cannot create this user role");
		}
		User user = userMapper.toEntity(request, passwordEncoder.encode(request.getPassword()), role);
		user.setEmail(email);
		user.setPhone(phone);
		user.setStatus(UserStatus.ACTIVE);
		return userMapper.toResponse(userRepository.save(user));
	}

	@Override
	public UserResponse updateUserStatus(Long userId, UserStatusUpdateRequest request) {
		User user = findUser(userId);
		if (!isKitchenStaffRole(user.getRole())) {
			throw new IllegalArgumentException("Only kitchen staff accounts can be managed here");
		}
		UserStatus newStatus = request.getStatus();
		user.setStatus(newStatus);
		if (newStatus == UserStatus.ACTIVE) {
			user.setFailedLoginAttempts(0);
			user.setLockedUntil(null);
		} else {
			refreshTokenService.revokeAllUserTokens(user);
		}
		return userMapper.toResponse(userRepository.save(user));
	}

	@Override
	@Transactional(readOnly = true)
	public List<UserResponse> getActiveKitchenOwners() {
		return userRepository.findAllByRoleAndStatus(UserRole.KITCHEN_OWNER, UserStatus.ACTIVE)
				.stream().map(userMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public UserResponse getMyProfile(Long userId) {
		return userMapper.toResponse(findUser(userId));
	}

	@Override
	public UserResponse updateMyProfile(Long userId, UserProfileUpdateRequest request) {
		User user = findUser(userId);
		boolean contactChanged = false;
		if (request.getFullName() != null && !request.getFullName().isBlank()) {
			user.setFullName(request.getFullName().trim());
		}
		String email = normalizeEmail(request.getEmail());
		if (email != null && !email.equalsIgnoreCase(user.getEmail())) {
			userRepository.findByEmail(email).filter(existing -> !existing.getId().equals(userId))
					.ifPresent(existing -> { throw new IllegalArgumentException("Email is already registered"); });
			user.setEmail(email);
			user.setEmailVerified(false);
			contactChanged = true;
		}
		String phone = normalizePhone(request.getPhone());
		if (phone != null && !phone.equals(user.getPhone())) {
			userRepository.findByPhone(phone).filter(existing -> !existing.getId().equals(userId))
					.ifPresent(existing -> { throw new IllegalArgumentException("Phone number is already registered"); });
			user.setPhone(phone);
			user.setPhoneVerified(false);
			contactChanged = true;
		}
		if ((user.getEmail() == null || user.getEmail().isBlank())
				&& (user.getPhone() == null || user.getPhone().isBlank())) {
			throw new IllegalArgumentException("At least one email or phone number must remain on the account");
		}
		User updatedUser = userRepository.save(user);
		if (contactChanged) {
			refreshTokenService.revokeAllUserTokens(updatedUser);
		}
		return userMapper.toResponse(updatedUser);
	}

	@Override
	public void changePassword(Long userId, ChangePasswordRequest request) {
		User user = findUser(userId);
		if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
			throw new IllegalArgumentException("Current password is incorrect");
		}
		if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
			throw new IllegalArgumentException("New password must be different from the current password");
		}
		user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
		userRepository.save(user);
		refreshTokenService.revokeAllUserTokens(user);
		log.info("Password changed and refresh sessions revoked for user ID: {}", userId);
	}

	private boolean isKitchenStaffRole(UserRole role) {
		return role == UserRole.KITCHEN_MANAGER || role == UserRole.KITCHEN_STAFF
				|| role == UserRole.DELIVERY_PERSON;
	}

	private User findUser(Long userId) {
		return userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));
	}

	private String normalizeEmail(String email) {
		return email == null || email.isBlank() ? null : email.trim().toLowerCase();
	}

	private String normalizePhone(String phone) {
		return phone == null || phone.isBlank() ? null : phone.trim();
	}
}
