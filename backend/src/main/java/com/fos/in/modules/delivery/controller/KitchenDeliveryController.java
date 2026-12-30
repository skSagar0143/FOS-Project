package com.fos.in.modules.delivery.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.delivery.dto.AssignDeliveryRequest;
import com.fos.in.modules.delivery.dto.DeliveryAssignmentResponse;
import com.fos.in.modules.delivery.service.DeliveryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/orders")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER')")
public class KitchenDeliveryController {

	private final DeliveryService deliveryService;

	@PostMapping("/{orderId}/assign-delivery")
	public ResponseEntity<DeliveryAssignmentResponse> assignDelivery(@PathVariable Long orderId,
			@Valid @RequestBody AssignDeliveryRequest request) {

		return ResponseEntity.ok(deliveryService.assignDelivery(orderId, request));
	}
}