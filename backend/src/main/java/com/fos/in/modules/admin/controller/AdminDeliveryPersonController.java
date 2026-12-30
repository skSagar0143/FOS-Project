package com.fos.in.modules.admin.controller;

import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminDeliveryPersonDetailResponse;
import com.fos.in.modules.admin.dto.AdminDeliveryPersonResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.admin.service.AdminDeliveryPersonService;
import com.fos.in.modules.user.enums.UserStatus;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/delivery-persons")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminDeliveryPersonController {

	private final AdminDeliveryPersonService adminDeliveryPersonService;

	@GetMapping
	public Page<AdminDeliveryPersonResponse> searchDeliveryPersons(@RequestParam(required = false) String search,
			@RequestParam(required = false) UserStatus status, @RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {

		return adminDeliveryPersonService.searchDeliveryPersons(search, status, page, size);
	}

	@GetMapping("/{deliveryPersonId}")
	public AdminDeliveryPersonDetailResponse getDeliveryPersonDetails(@PathVariable Long deliveryPersonId) {

		return adminDeliveryPersonService.getDeliveryPersonDetails(deliveryPersonId);
	}

	@PatchMapping("/{deliveryPersonId}/status")
	public AdminDeliveryPersonResponse updateDeliveryPersonStatus(@PathVariable Long deliveryPersonId,
			@Valid @RequestBody AdminUserStatusRequest request) {

		return adminDeliveryPersonService.updateDeliveryPersonStatus(deliveryPersonId, request);
	}
}