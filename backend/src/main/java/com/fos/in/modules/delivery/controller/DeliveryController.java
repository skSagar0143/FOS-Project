package com.fos.in.modules.delivery.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.delivery.dto.CompleteDeliveryRequest;
import com.fos.in.modules.delivery.dto.DeliveryAssignmentResponse;
import com.fos.in.modules.delivery.dto.DeliveryAvailabilityRequest;
import com.fos.in.modules.delivery.dto.DeliveryLocationUpdateRequest;
import com.fos.in.modules.delivery.dto.DeliveryAvailabilityResponse;
import com.fos.in.modules.delivery.dto.RespondDeliveryAssignmentRequest;
import com.fos.in.modules.delivery.service.DeliveryService;
import com.fos.in.modules.payment.dto.PaymentResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/delivery/assignments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DELIVERY_PERSON')")
public class DeliveryController {

	private final DeliveryService deliveryService;

	@GetMapping("/availability")
	public ResponseEntity<DeliveryAvailabilityResponse> getMyAvailability(@AuthenticationPrincipal Jwt jwt) {
		Long deliveryPersonId = jwt.getClaim("userId");
		return ResponseEntity.ok(new DeliveryAvailabilityResponse(deliveryService.getMyAvailability(deliveryPersonId)));
	}

	@PatchMapping("/availability")
	public ResponseEntity<DeliveryAvailabilityResponse> updateMyAvailability(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody DeliveryAvailabilityRequest request) {
		Long deliveryPersonId = jwt.getClaim("userId");
		return ResponseEntity.ok(
				new DeliveryAvailabilityResponse(deliveryService.updateMyAvailability(deliveryPersonId, request.getAvailable())));
	}

	@GetMapping
	public ResponseEntity<List<DeliveryAssignmentResponse>> getMyDeliveries(@AuthenticationPrincipal Jwt jwt) {

		Long deliveryPersonId = jwt.getClaim("userId");

		return ResponseEntity.ok(deliveryService.getMyDeliveries(deliveryPersonId));
	}

	@GetMapping("/active")
	public ResponseEntity<List<DeliveryAssignmentResponse>> getMyActiveDeliveries(@AuthenticationPrincipal Jwt jwt) {

		Long deliveryPersonId = jwt.getClaim("userId");

		return ResponseEntity.ok(deliveryService.getMyActiveDeliveries(deliveryPersonId));
	}

	@GetMapping("/{assignmentId}")
	public ResponseEntity<DeliveryAssignmentResponse> getDeliveryDetails(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long assignmentId) {

		Long deliveryPersonId = jwt.getClaim("userId");

		return ResponseEntity.ok(deliveryService.getDeliveryDetails(deliveryPersonId, assignmentId));
	}

	@PostMapping("/{assignmentId}/accept")
	public ResponseEntity<DeliveryAssignmentResponse> acceptAssignment(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long assignmentId) {
		Long deliveryPersonId = jwt.getClaim("userId");
		return ResponseEntity.ok(deliveryService.respondToAssignment(deliveryPersonId, assignmentId, true, null));
	}

	@PostMapping("/{assignmentId}/reject")
	public ResponseEntity<DeliveryAssignmentResponse> rejectAssignment(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long assignmentId, @Valid @RequestBody RespondDeliveryAssignmentRequest request) {
		Long deliveryPersonId = jwt.getClaim("userId");
		return ResponseEntity
				.ok(deliveryService.respondToAssignment(deliveryPersonId, assignmentId, false, request.getReason()));
	}

	@PostMapping("/{assignmentId}/pickup")
	public ResponseEntity<DeliveryAssignmentResponse> pickupOrder(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long assignmentId) {

		Long deliveryPersonId = jwt.getClaim("userId");

		return ResponseEntity.ok(deliveryService.pickupOrder(deliveryPersonId, assignmentId));
	}

	@PostMapping("/{assignmentId}/complete")
	public ResponseEntity<DeliveryAssignmentResponse> completeDelivery(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long assignmentId, @Valid @RequestBody CompleteDeliveryRequest request) {

		Long deliveryPersonId = jwt.getClaim("userId");

		return ResponseEntity
				.ok(deliveryService.completeDelivery(deliveryPersonId, assignmentId, request.getDeliveryNote()));
	}

	@PatchMapping("/{assignmentId}/location")
	public ResponseEntity<Void> updateLocation(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long assignmentId, @Valid @RequestBody DeliveryLocationUpdateRequest request) {
		Long deliveryPersonId = jwt.getClaim("userId");
		deliveryService.updateMyLocation(deliveryPersonId, assignmentId, request.getLatitude(), request.getLongitude());
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/{assignmentId}/collect-cash")
	public ResponseEntity<PaymentResponse> collectCash(@PathVariable Long assignmentId,
			@AuthenticationPrincipal Jwt jwt) {

		Long deliveryPersonId = jwt.getClaim("userId");

		return ResponseEntity.ok(deliveryService.collectCash(assignmentId, deliveryPersonId));
	}
}