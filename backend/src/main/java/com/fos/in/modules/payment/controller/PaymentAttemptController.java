package com.fos.in.modules.payment.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.payment.dto.PaymentAttemptResponse;
import com.fos.in.modules.payment.service.PaymentAttemptService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers/payments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class PaymentAttemptController {

	private final PaymentAttemptService paymentAttemptService;

	@GetMapping("/{paymentId}/attempts")
	public List<PaymentAttemptResponse> getPaymentAttempts(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long paymentId) {

		Long customerId = jwt.getClaim("userId");

		return paymentAttemptService.getPaymentAttempts(customerId, paymentId);
	}
}