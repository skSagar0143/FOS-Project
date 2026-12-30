package com.fos.in.modules.order.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.OrderTrackingResponse;
import com.fos.in.modules.order.dto.PlaceOrderRequest;
import com.fos.in.modules.order.service.OrderService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers/orders")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class OrderController {

	private final OrderService orderService;

	@PostMapping
	public ResponseEntity<OrderResponse> placeOrder(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody PlaceOrderRequest request) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.status(HttpStatus.CREATED).body(orderService.placeOrder(customerId, request));
	}

	@GetMapping
	public ResponseEntity<Page<OrderResponse>> getCustomerOrders(@AuthenticationPrincipal Jwt jwt,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(orderService.getCustomerOrders(customerId, page, size));
	}

	@GetMapping("/{orderId}")
	public ResponseEntity<OrderResponse> getOrder(@AuthenticationPrincipal Jwt jwt, @PathVariable Long orderId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(orderService.getOrder(customerId, orderId));
	}

	@GetMapping("/number/{orderNumber}")
	public ResponseEntity<OrderResponse> getOrderByNumber(@AuthenticationPrincipal Jwt jwt,
			@PathVariable String orderNumber) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(orderService.getOrderByNumber(customerId, orderNumber));
	}

	@DeleteMapping("/{orderId}/cancel")
	public ResponseEntity<OrderResponse> cancelOrder(@AuthenticationPrincipal Jwt jwt, @PathVariable Long orderId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(orderService.cancelOrder(customerId, orderId));
	}

	@PostMapping("/{orderId}/reorder")
	public ResponseEntity<CartResponse> reorder(@AuthenticationPrincipal Jwt jwt, @PathVariable Long orderId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(orderService.reorder(customerId, orderId));
	}

	@GetMapping("/{orderId}/tracking")
	public ResponseEntity<OrderTrackingResponse> getOrderTracking(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long orderId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(orderService.getOrderTracking(customerId, orderId));
	}
}
