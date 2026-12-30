package com.fos.in.modules.order.controller;

import java.time.LocalDate;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.RejectOrderRequest;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.service.KitchenOrderService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/orders")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER', 'KITCHEN_STAFF')")
public class KitchenOrderController {

	private final KitchenOrderService kitchenOrderService;

	@GetMapping
	public ResponseEntity<List<OrderResponse>> getOrders(
			@RequestParam Long kitchenId,
			@RequestParam(required = false) OrderStatus status,
			@RequestParam(required = false) String search,
			@RequestParam(required = false) LocalDate startDate,
			@RequestParam(required = false) LocalDate endDate,
			@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenOrderService.getOrders(kitchenId, userId, status,
				search, startDate == null ? null : startDate.atStartOfDay(),
				endDate == null ? null : endDate.plusDays(1).atStartOfDay()));
	}

	@GetMapping("/{orderId}")
	public ResponseEntity<OrderResponse> getOrderDetails(@RequestParam Long kitchenId,
			@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenOrderService.getOrderDetails(kitchenId, orderId, userId));
	}

	@PostMapping("/{orderId}/accept")
	public ResponseEntity<OrderResponse> acceptOrder(@RequestParam Long kitchenId,
			@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenOrderService.acceptOrder(kitchenId, orderId, userId));
	}

	@PostMapping("/{orderId}/reject")
	public ResponseEntity<OrderResponse> rejectOrder(@RequestParam Long kitchenId,
			@PathVariable Long orderId, @Valid @RequestBody RejectOrderRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenOrderService.rejectOrder(kitchenId, orderId, userId, request));
	}

	@PostMapping("/{orderId}/start-preparation")
	public ResponseEntity<OrderResponse> startPreparation(@RequestParam Long kitchenId,
			@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenOrderService.startPreparation(kitchenId, orderId, userId));
	}

	@PostMapping("/{orderId}/ready-for-pickup")
	public ResponseEntity<OrderResponse> markReadyForPickup(@RequestParam Long kitchenId,
			@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenOrderService.markReadyForPickup(kitchenId, orderId, userId));
	}
}
