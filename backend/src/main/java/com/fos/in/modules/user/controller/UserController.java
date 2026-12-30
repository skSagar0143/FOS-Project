package com.fos.in.modules.user.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.user.dto.ChangePasswordRequest;
import com.fos.in.modules.user.dto.StaffRegistrationRequest;
import com.fos.in.modules.user.dto.UserProfileUpdateRequest;
import com.fos.in.modules.user.dto.UserResponse;
import com.fos.in.modules.user.dto.UserStatusUpdateRequest;
import com.fos.in.modules.user.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

	private final UserService userService;

	@GetMapping("/me")
	@PreAuthorize("isAuthenticated()")
	public ResponseEntity<UserResponse> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
		return ResponseEntity.ok(userService.getMyProfile(extractUserId(jwt)));
	}

	@PatchMapping("/me")
	@PreAuthorize("isAuthenticated()")
	public ResponseEntity<UserResponse> updateMyProfile(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody UserProfileUpdateRequest request) {
		return ResponseEntity.ok(userService.updateMyProfile(extractUserId(jwt), request));
	}

	@PostMapping("/me/change-password")
	@PreAuthorize("isAuthenticated()")
	public ResponseEntity<Void> changePassword(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody ChangePasswordRequest request) {
		userService.changePassword(extractUserId(jwt), request);
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/{id}")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
		return ResponseEntity.ok(userService.getUserById(id));
	}

	@GetMapping
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<UserResponse>> getAllUsers() {
		return ResponseEntity.ok(userService.getAllUsers());
	}

	@PostMapping("/staff")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<UserResponse> createStaff(@Valid @RequestBody StaffRegistrationRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(userService.createStaff(request));
	}

	@PatchMapping("/{id}/status")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<UserResponse> updateUserStatus(@PathVariable Long id,
			@Valid @RequestBody UserStatusUpdateRequest request) {
		return ResponseEntity.ok(userService.updateUserStatus(id, request));
	}

	@GetMapping("/kitchen-owners")
	@PreAuthorize("hasRole('SUPER_ADMIN')")
	public ResponseEntity<List<UserResponse>> getActiveKitchenOwners() {
		return ResponseEntity.ok(userService.getActiveKitchenOwners());
	}

	private Long extractUserId(Jwt jwt) {
		if (jwt == null || jwt.getClaim("userId") == null) {
			throw new IllegalStateException("Authenticated user ID is missing");
		}
		Object value = jwt.getClaim("userId");
		try {
			return Long.valueOf(value.toString());
		} catch (NumberFormatException exception) {
			throw new IllegalStateException("Invalid authenticated user ID", exception);
		}
	}
}
