
package com.fos.in.modules.admin.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminUserResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.admin.service.AdminUserService;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminUserController {

	private final AdminUserService adminUserService;

	@GetMapping
	public ResponseEntity<Page<AdminUserResponse>> searchUsers(@RequestParam(required = false) String search,
			@RequestParam(required = false) UserRole role, @RequestParam(required = false) UserStatus status,
			@PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

		return ResponseEntity.ok(adminUserService.searchUsers(search, role, status, pageable));
	}

	@GetMapping("/{userId}")
	public ResponseEntity<AdminUserResponse> getUserDetails(@PathVariable Long userId) {

		return ResponseEntity.ok(adminUserService.getUserDetails(userId));
	}

	@PatchMapping("/{userId}/status")
	public ResponseEntity<AdminUserResponse> updateUserStatus(@PathVariable Long userId,
			@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AdminUserStatusRequest request) {

		Long adminId = extractAdminId(jwt);

		return ResponseEntity.ok(adminUserService.updateUserStatus(userId, adminId, request));
	}

	private Long extractAdminId(Jwt jwt) {

		if (jwt == null || jwt.getClaim("userId") == null) {
			throw new IllegalStateException("Admin user ID is missing");
		}

		try {
			return Long.valueOf(jwt.getClaim("userId").toString());
		} catch (NumberFormatException exception) {
			throw new IllegalStateException("Invalid admin user ID", exception);
		}
	}
}
