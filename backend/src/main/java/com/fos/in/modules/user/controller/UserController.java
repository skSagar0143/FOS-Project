package com.fos.in.modules.user.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.user.dto.StaffRegistrationRequest;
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

	// Kitchen owner: get user details
	@GetMapping("/{id}")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {

		return ResponseEntity.ok(userService.getUserById(id));
	}

	// Kitchen owner: get users
	@GetMapping
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<UserResponse>> getAllUsers() {

		return ResponseEntity.ok(userService.getAllUsers());
	}

	// Kitchen owner: create staff
	@PostMapping("/staff")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<UserResponse> createStaff(@Valid @RequestBody StaffRegistrationRequest request) {

		UserResponse response = userService.createStaff(request);

		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	// Kitchen owner: update staff status
	@PatchMapping("/{id}/status")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<UserResponse> updateUserStatus(@PathVariable Long id,
			@Valid @RequestBody UserStatusUpdateRequest request) {

		UserResponse response = userService.updateUserStatus(id, request);

		return ResponseEntity.ok(response);
	}

	// SUPER_ADMIN: list active kitchen owners for kitchen assignment
	@GetMapping("/kitchen-owners")
	@PreAuthorize("hasRole('SUPER_ADMIN')")
	public ResponseEntity<List<UserResponse>> getActiveKitchenOwners() {

		return ResponseEntity.ok(userService.getActiveKitchenOwners());
	}
}
