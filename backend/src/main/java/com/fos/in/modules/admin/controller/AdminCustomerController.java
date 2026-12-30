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

import com.fos.in.modules.admin.dto.AdminCustomerDetailResponse;
import com.fos.in.modules.admin.dto.AdminCustomerResponse;
import com.fos.in.modules.admin.dto.AdminUserStatusRequest;
import com.fos.in.modules.admin.service.AdminCustomerService;
import com.fos.in.modules.user.enums.UserStatus;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminCustomerController {

	private final AdminCustomerService adminCustomerService;

	// Paginated customer listing and search
	@GetMapping
	public Page<AdminCustomerResponse> searchCustomers(@RequestParam(required = false) String search,
			@RequestParam(required = false) UserStatus status, @RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {

		return adminCustomerService.searchCustomers(search, status, page, size);
	}

	// Complete customer details and recent order summary
	@GetMapping("/{customerId}")
	public AdminCustomerDetailResponse getCustomerDetails(@PathVariable Long customerId) {

		return adminCustomerService.getCustomerDetails(customerId);
	}

	// Activate or disable a customer account
	@PatchMapping("/{customerId}/status")
	public AdminCustomerResponse updateCustomerStatus(@PathVariable Long customerId,
			@Valid @RequestBody AdminUserStatusRequest request) {

		return adminCustomerService.updateCustomerStatus(customerId, request);
	}
}