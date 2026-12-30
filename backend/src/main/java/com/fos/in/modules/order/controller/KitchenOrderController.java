package com.fos.in.modules.order.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER')")
public class KitchenOrderController {

	private final KitchenOrderService kitchenOrderService;

	@GetMapping
	public ResponseEntity<List<OrderResponse>> getAllOrders(@RequestParam(required = false) OrderStatus status) {

		if (status != null) {
			return ResponseEntity.ok(kitchenOrderService.getOrdersByStatus(status));
		}

		return ResponseEntity.ok(kitchenOrderService.getAllOrders());
	}

	@GetMapping("/{orderId}")
	public ResponseEntity<OrderResponse> getOrderDetails(@PathVariable Long orderId) {

		return ResponseEntity.ok(kitchenOrderService.getOrderDetails(orderId));
	}

	@PostMapping("/{orderId}/accept")
	public ResponseEntity<OrderResponse> acceptOrder(@PathVariable Long orderId) {

		return ResponseEntity.ok(kitchenOrderService.acceptOrder(orderId));
	}

	@PostMapping("/{orderId}/reject")
	public ResponseEntity<OrderResponse> rejectOrder(@PathVariable Long orderId,
			@Valid @RequestBody RejectOrderRequest request) {

		return ResponseEntity.ok(kitchenOrderService.rejectOrder(orderId, request));
	}

	@PostMapping("/{orderId}/start-preparation")
	public ResponseEntity<OrderResponse> startPreparation(@PathVariable Long orderId) {

		return ResponseEntity.ok(kitchenOrderService.startPreparation(orderId));
	}

	@PostMapping("/{orderId}/ready-for-pickup")
	public ResponseEntity<OrderResponse> markReadyForPickup(@PathVariable Long orderId) {

		return ResponseEntity.ok(kitchenOrderService.markReadyForPickup(orderId));
	}
}