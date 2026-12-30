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
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.kitchen.dto.KitchenRequest;
import com.fos.in.modules.kitchen.dto.KitchenResponse;
import com.fos.in.modules.kitchen.service.KitchenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen")
@RequiredArgsConstructor
public class KitchenController {

	private final KitchenService kitchenService;

	@PostMapping
	@PreAuthorize("hasAnyRole('SUPER_ADMIN', 'KITCHEN_OWNER')")
	public ResponseEntity<KitchenResponse> createKitchen(@Valid @RequestBody KitchenRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		if (jwt != null && "KITCHEN_OWNER".equals(jwt.getClaimAsString("role"))) {
			request.setOwnerUserId(Long.valueOf(jwt.getClaim("userId").toString()));
		} else if (request.getOwnerUserId() == null) {
			throw new IllegalArgumentException("Please select a kitchen owner");
		}
		return ResponseEntity.status(HttpStatus.CREATED).body(kitchenService.createKitchen(request));
	}

	@GetMapping("/accessible")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER', 'KITCHEN_STAFF')")
	public ResponseEntity<List<KitchenResponse>> getAccessibleKitchens(@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenService.getAccessibleKitchens(userId));
	}

	@GetMapping("/{id}")
	public ResponseEntity<KitchenResponse> getKitchenById(@PathVariable Long id) {
		return ResponseEntity.ok(kitchenService.getPublicKitchenById(id));
	}

	@GetMapping
	public ResponseEntity<List<KitchenResponse>> getAllKitchens() {
		return ResponseEntity.ok(kitchenService.getPublicKitchens());
	}

	@PutMapping("/{id}")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<KitchenResponse> updateKitchen(@PathVariable Long id,
			@Valid @RequestBody KitchenRequest request, @AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenService.updateKitchen(id, request, userId));
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('SUPER_ADMIN')")
	public ResponseEntity<Void> deleteKitchen(@PathVariable Long id) {
		kitchenService.deleteKitchen(id);
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/my")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<KitchenResponse>> getMyKitchens(@AuthenticationPrincipal Jwt jwt) {
		Long userId = Long.valueOf(jwt.getClaim("userId").toString());
		return ResponseEntity.ok(kitchenService.getMyKitchens(userId));
	}
}
