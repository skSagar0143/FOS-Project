package com.fos.in.modules.admin.controller;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminPaymentDetailResponse;
import com.fos.in.modules.admin.dto.AdminPaymentResponse;
import com.fos.in.modules.admin.service.AdminPaymentService;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/payments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminPaymentController {

	private final AdminPaymentService adminPaymentService;

	@GetMapping
	public Page<AdminPaymentResponse> searchPayments(@RequestParam(required = false) String search,
			@RequestParam(required = false) PaymentStatus paymentStatus,
			@RequestParam(required = false) PaymentMethod paymentMethod,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
			@RequestParam(defaultValue = "createdAt") String sortBy,
			@RequestParam(defaultValue = "DESC") String direction) {

		if (!java.util.List.of("createdAt", "amount", "paymentStatus", "paidAt").contains(sortBy)) {
			throw new IllegalArgumentException("Invalid sort field");
		}

		Sort.Direction sortDirection = Sort.Direction.fromString(direction);

		Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortBy));

		return adminPaymentService.searchPayments(search, paymentStatus, paymentMethod, startDate, endDate, pageable);
	}

	@GetMapping("/{paymentId}")
	public AdminPaymentDetailResponse getPaymentDetails(@PathVariable Long paymentId) {

		return adminPaymentService.getPaymentDetails(paymentId);
	}
}