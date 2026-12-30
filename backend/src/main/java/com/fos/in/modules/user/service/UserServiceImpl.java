
package com.fos.in.modules.user.service;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.service.PlatformSettingsService;
import com.fos.in.modules.user.dto.RegistrationRequest;
import com.fos.in.modules.user.dto.StaffRegistrationRequest;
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

		String email = request.getEmail() == null || request.getEmail().isBlank() ? null
				: request.getEmail().trim().toLowerCase();

		String phone = request.getPhone() == null || request.getPhone().isBlank() ? null : request.getPhone().trim();

		if (email == null && phone == null) {
			throw new IllegalArgumentException("Email or phone number is required");
		}

		if (email != null) {
			log.info("[REPOSITORY CALL] UserRepository.existsByEmail()");
			if (userRepository.existsByEmail(email)) {
				throw new IllegalArgumentException("Email is already registered");
			}
		}

		if (phone != null) {
			log.info("[REPOSITORY CALL] UserRepository.existsByPhone()");
			if (userRepository.existsByPhone(phone)) {
				throw new IllegalArgumentException("Phone number is already registered");
			}
		}

		log.info("[USER SERVICE] PasswordEncoder.encode()");

		String encodedPassword = passwordEncoder.encode(request.getPassword());

		User user = User.builder().fullName(request.getFullName().trim()).email(email).phone(phone)
				.passwordHash(encodedPassword).role(UserRole.USER).status(UserStatus.ACTIVE).emailVerified(false)
				.phoneVerified(false).failedLoginAttempts(0).build();

		log.info("[REPOSITORY CALL] UserRepository.save()");

		User savedUser = userRepository.save(user);

		log.info("[USER SERVICE] Registration successful. User ID: {}, Role: {}, Status: {}", savedUser.getId(),
				savedUser.getRole(), savedUser.getStatus());

		log.info("[USER SERVICE] UserServiceImpl.registerUser() - END");

		return userMapper.toResponse(savedUser);
	}

	@Override
	@Transactional(readOnly = true)
	public UserResponse getUserById(Long id) {

		User user = userRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + id));

		return userMapper.toResponse(user);
	}

	@Override
	@Transactional(readOnly = true)
	public List<UserResponse> getAllUsers() {

		return userRepository.findAll().stream().map(userMapper::toResponse).toList();
	}

	@Override
	public UserResponse createStaff(StaffRegistrationRequest request) {

		// Check duplicate email
		if (userRepository.existsByEmail(request.getEmail())) {
			throw new IllegalArgumentException("Email already registered");
		}

		// Check duplicate phone
		if (userRepository.existsByPhone(request.getPhone())) {
			throw new IllegalArgumentException("Phone number already registered");
		}

		// Allow only staff roles
		UserRole role;

		try {
			role = UserRole.valueOf(request.getRole().toUpperCase());
		} catch (IllegalArgumentException ex) {
			throw new IllegalArgumentException("Invalid staff role");
		}

		if (role != UserRole.KITCHEN_MANAGER && role != UserRole.KITCHEN_STAFF && role != UserRole.DELIVERY_PERSON) {
			throw new IllegalArgumentException("You cannot create this user role");
		}

		// Encode password
		String encodedPassword = passwordEncoder.encode(request.getPassword());

		// Create user
		User user = userMapper.toEntity(request, encodedPassword, role);

		// Staff accounts are active when created by the owner
		user.setStatus(UserStatus.ACTIVE);

		User savedUser = userRepository.save(user);

		log.info("Staff account created successfully. User ID: {}, Role: {}", savedUser.getId(), savedUser.getRole());

		return userMapper.toResponse(savedUser);
	}

	@Override
	public UserResponse updateUserStatus(Long userId, UserStatusUpdateRequest request) {

		User user = userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));

		// Prevent changing the owner's own account through staff management
		if (user.getRole() == UserRole.KITCHEN_OWNER || user.getRole() == UserRole.SUPER_ADMIN) {
			throw new IllegalArgumentException("Owner and super admin status cannot be changed here");
		}

		UserStatus newStatus = request.getStatus();

		user.setStatus(newStatus);

		// Reset temporary login lock information when reactivating
		if (newStatus == UserStatus.ACTIVE) {
			user.setFailedLoginAttempts(0);
			user.setLockedUntil(null);
		}

		User updatedUser = userRepository.save(user);
		if (newStatus != UserStatus.ACTIVE) {
			refreshTokenService.revokeAllUserTokens(user);
		}
		log.info("User status updated. User ID: {}, Status: {}", updatedUser.getId(), updatedUser.getStatus());

		return userMapper.toResponse(updatedUser);
	}

	@Override
	@Transactional(readOnly = true)
	public List<UserResponse> getActiveKitchenOwners() {

		log.info("Fetching active kitchen owners");

		return userRepository.findAllByRoleAndStatus(UserRole.KITCHEN_OWNER, UserStatus.ACTIVE).stream()
				.map(userMapper::toResponse).toList();
	}
}
