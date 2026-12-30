
package com.fos.in.modules.kitchen.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.kitchen.dto.KitchenClosureRequest;
import com.fos.in.modules.kitchen.dto.KitchenClosureResponse;
import com.fos.in.modules.kitchen.dto.KitchenClosureSummaryResponse;
import com.fos.in.modules.kitchen.dto.KitchenOperatingHoursResponse;
import com.fos.in.modules.kitchen.dto.KitchenOperationalStatusResponse;
import com.fos.in.modules.kitchen.dto.UpdateKitchenOperatingHoursRequest;
import com.fos.in.modules.kitchen.dto.UpdateKitchenAvailabilityRequest;
import com.fos.in.modules.kitchen.service.KitchenOperationsService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/{kitchenId}/operations")
@RequiredArgsConstructor
public class KitchenOperationsController {

	private final KitchenOperationsService kitchenOperationsService;

	private Long getUserId(Jwt jwt) {
		return Long.valueOf(jwt.getClaim("userId").toString());
	}

	@GetMapping("/hours")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<KitchenOperatingHoursResponse>> getOperatingHours(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {

		return ResponseEntity.ok(kitchenOperationsService.getOperatingHours(kitchenId, getUserId(jwt)));
	}

	@PutMapping("/hours")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<KitchenOperatingHoursResponse>> updateOperatingHours(@PathVariable Long kitchenId,
			@Valid @RequestBody UpdateKitchenOperatingHoursRequest request, @AuthenticationPrincipal Jwt jwt) {

		return ResponseEntity.ok(kitchenOperationsService.updateOperatingHours(kitchenId, request, getUserId(jwt)));
	}

	@PostMapping("/closures")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<KitchenClosureResponse> createClosure(@PathVariable Long kitchenId,
			@Valid @RequestBody KitchenClosureRequest request, @AuthenticationPrincipal Jwt jwt) {

		return ResponseEntity.status(HttpStatus.CREATED)
				.body(kitchenOperationsService.createClosure(kitchenId, request, getUserId(jwt)));
	}

	@GetMapping("/closures")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<KitchenClosureResponse>> getClosures(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {

		return ResponseEntity.ok(kitchenOperationsService.getClosures(kitchenId, getUserId(jwt)));
	}

	@DeleteMapping("/closures/{closureId}")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<Void> cancelClosure(@PathVariable Long kitchenId, @PathVariable Long closureId,
			@AuthenticationPrincipal Jwt jwt) {

		kitchenOperationsService.cancelClosure(kitchenId, closureId, getUserId(jwt));

		return ResponseEntity.noContent().build();
	}

	@PatchMapping("/availability")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<KitchenOperationalStatusResponse> updateAvailability(@PathVariable Long kitchenId,
			@Valid @RequestBody UpdateKitchenAvailabilityRequest request, @AuthenticationPrincipal Jwt jwt) {

		return ResponseEntity.ok(kitchenOperationsService.updateManualAvailability(kitchenId, getUserId(jwt),
				request.getIsOpen()));
	}

	@GetMapping("/status")
	public ResponseEntity<KitchenOperationalStatusResponse> getOperationalStatus(@PathVariable Long kitchenId) {

		return ResponseEntity.ok(kitchenOperationsService.getOperationalStatus(kitchenId));
	}

	@GetMapping("/closure-summary")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<KitchenClosureSummaryResponse> getClosureSummary(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {

		Long userId = getUserId(jwt);

		return ResponseEntity.ok(kitchenOperationsService.getClosureSummary(kitchenId, userId));
	}
}
