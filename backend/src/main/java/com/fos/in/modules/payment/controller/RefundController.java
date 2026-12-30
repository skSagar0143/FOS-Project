package com.fos.in.modules.payment.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.payment.dto.RefundRequest;
import com.fos.in.modules.payment.dto.RefundResponse;
import com.fos.in.modules.payment.service.RefundService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/payments/{paymentId}/refunds")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER')")
public class RefundController {

	private final RefundService refundService;

	@PostMapping
	public ResponseEntity<RefundResponse> createRefund(@PathVariable Long paymentId,
			@Valid @RequestBody RefundRequest request, @RequestHeader("Idempotency-Key") String idempotencyKey) {

		RefundResponse response = refundService.createRefund(paymentId, request, idempotencyKey);

		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@GetMapping
	public ResponseEntity<List<RefundResponse>> getRefundHistory(@PathVariable Long paymentId) {

		return ResponseEntity.ok(refundService.getRefundHistory(paymentId));
	}
}