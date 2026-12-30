package com.fos.in.modules.delivery.controller;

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

import com.fos.in.modules.delivery.dto.AssignDeliveryRequest;
import com.fos.in.modules.delivery.dto.DeliveryAssignmentResponse;
import com.fos.in.modules.delivery.dto.KitchenDeliveryPersonResponse;
import com.fos.in.modules.delivery.service.DeliveryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER')")
public class KitchenDeliveryController {

	private final DeliveryService deliveryService;

	@GetMapping("/{kitchenId}/deliveries")
	public ResponseEntity<List<DeliveryAssignmentResponse>> getKitchenDeliveries(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(deliveryService.getKitchenDeliveries(kitchenId, userId));
	}

	@GetMapping("/{kitchenId}/delivery-people")
	public ResponseEntity<List<KitchenDeliveryPersonResponse>> getKitchenDeliveryPeople(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(deliveryService.getKitchenDeliveryPeople(kitchenId, userId));
	}

	@PostMapping("/orders/{orderId}/assign-delivery")
	public ResponseEntity<DeliveryAssignmentResponse> assignDelivery(@PathVariable Long orderId,
			@RequestParam Long kitchenId, @Valid @RequestBody AssignDeliveryRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(deliveryService.assignDelivery(orderId, kitchenId, userId, request));
	}
}
