package com.fos.in.modules.admin.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;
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

import com.fos.in.modules.admin.dto.AdminKitchenResponse;
import com.fos.in.modules.admin.dto.AdminKitchenStatusRequest;
import com.fos.in.modules.admin.service.AdminKitchenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/kitchens")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminKitchenController {

	private final AdminKitchenService adminKitchenService;

	@GetMapping
	public Page<AdminKitchenResponse> searchKitchens(@RequestParam(required = false) String search,
			@RequestParam(required = false) Boolean adminEnabled, @RequestParam(required = false) Boolean isOpen,
			@PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

		return adminKitchenService.searchKitchens(search, adminEnabled, isOpen, pageable);
	}

	@GetMapping("/{kitchenId}")
	public AdminKitchenResponse getKitchenDetails(@PathVariable Long kitchenId) {

		return adminKitchenService.getKitchenDetails(kitchenId);
	}

	@PatchMapping("/{kitchenId}/status")
	public AdminKitchenResponse updateKitchenStatus(@PathVariable Long kitchenId,
			@Valid @RequestBody AdminKitchenStatusRequest request, @AuthenticationPrincipal Jwt jwt) {

		Number userIdClaim = jwt.getClaim("userId");

		if (userIdClaim == null) {
			throw new IllegalArgumentException("Admin user ID missing from token");
		}

		return adminKitchenService.updateKitchenStatus(kitchenId, userIdClaim.longValue(), request);
	}
}