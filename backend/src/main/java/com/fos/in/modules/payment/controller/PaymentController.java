
package com.fos.in.modules.payment.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.payment.dto.OnlinePaymentResponse;
import com.fos.in.modules.payment.dto.PaymentResponse;
import com.fos.in.modules.payment.dto.PaymentVerificationRequest;
import com.fos.in.modules.payment.dto.PaymentVerificationResponse;
import com.fos.in.modules.payment.mapper.PaymentMapper;
import com.fos.in.modules.payment.repository.PaymentRepository;
import com.fos.in.modules.payment.service.PaymentService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers/payments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class PaymentController {

	private final PaymentRepository paymentRepository;
	private final PaymentMapper paymentMapper;
	private final CustomerOrderRepository orderRepository;
	private final PaymentService paymentService;

	@GetMapping
	public List<PaymentResponse> getMyPayments(@AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		return paymentRepository.findAllByOrderCustomerIdOrderByCreatedAtDesc(customerId).stream()
				.map(paymentMapper::toResponse).toList();
	}

	@PostMapping("/orders/{orderId}/online")
	public ResponseEntity<OnlinePaymentResponse> createOnlinePayment(@PathVariable Long orderId,
			@AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Order not found"));

		OnlinePaymentResponse response = paymentService.createOnlinePayment(order);

		return ResponseEntity.ok(response);
	}

	@PostMapping("/verify")
	public ResponseEntity<PaymentVerificationResponse> verifyPayment(
			@Valid @RequestBody PaymentVerificationRequest request, @AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		PaymentVerificationResponse response = paymentService.verifyOnlinePayment(customerId, request);

		return ResponseEntity.ok(response);
	}
}
