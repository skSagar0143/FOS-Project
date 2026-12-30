package com.fos.in.modules.admin.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminRefundResponse;
import com.fos.in.modules.admin.service.AdminRefundService;
import com.fos.in.modules.admin.service.AdminAuditLogService;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.service.RefundService;
import com.fos.in.modules.payment.enums.RefundStatus;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/refunds")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminRefundController {

	private final AdminRefundService adminRefundService;
	private final RefundService refundService;
	private final AdminAuditLogService adminAuditLogService;

	@GetMapping
	public Page<AdminRefundResponse> searchRefunds(@RequestParam(required = false) String search,
			@RequestParam(required = false) RefundStatus refundStatus,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
			@RequestParam(defaultValue = "createdAt") String sortBy,
			@RequestParam(defaultValue = "DESC") String direction) {

		if (page < 0 || size < 1 || size > 100) {
			throw new IllegalArgumentException("Invalid pagination parameters");
		}

		if (!List.of("createdAt", "amount", "refundStatus", "processedAt").contains(sortBy)) {
			throw new IllegalArgumentException("Invalid sort field");
		}

		Sort.Direction sortDirection = Sort.Direction.fromString(direction);

		Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortBy));

		return adminRefundService.searchRefunds(search, refundStatus, startDate, endDate, pageable);
	}

	@PostMapping("/payments/{paymentId}")
	public ResponseEntity<RefundResponse> executeRefund(@PathVariable Long paymentId,
			@Valid @RequestBody RefundRequest request,
			@RequestHeader("Idempotency-Key") String idempotencyKey) {
		RefundResponse response = refundService.createRefund(paymentId, request, idempotencyKey);
		adminAuditLogService.log(AdminAuditAction.PAYMENT_REFUND_INITIATED, AdminAuditTargetType.PAYMENT,
				paymentId, "Platform administrator initiated a payment refund.");
		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@GetMapping("/{refundId}")
	public AdminRefundResponse getRefundDetails(@PathVariable Long refundId) {

		return adminRefundService.getRefundDetails(refundId);
	}
}