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

	// Only SUPER_ADMIN can create a kitchen
	@PostMapping
	@PreAuthorize("hasRole('SUPER_ADMIN')")
	public ResponseEntity<KitchenResponse> createKitchen(@Valid @RequestBody KitchenRequest request) {

		return ResponseEntity.status(HttpStatus.CREATED).body(kitchenService.createKitchen(request));
	}

	// Public kitchen details
	@GetMapping("/{id}")
	public ResponseEntity<KitchenResponse> getKitchenById(@PathVariable Long id) {

		return ResponseEntity.ok(kitchenService.getPublicKitchenById(id));
	}

	// Public kitchen listing
	@GetMapping
	public ResponseEntity<List<KitchenResponse>> getAllKitchens() {

		return ResponseEntity.ok(kitchenService.getPublicKitchens());
	}

	// Kitchen owner can update only their own kitchen
	@PutMapping("/{id}")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<KitchenResponse> updateKitchen(@PathVariable Long id,
			@Valid @RequestBody KitchenRequest request, @AuthenticationPrincipal Jwt jwt) {

		Long userId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(kitchenService.updateKitchen(id, request, userId));
	}

	// Only SUPER_ADMIN can delete a kitchen
	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('SUPER_ADMIN')")
	public ResponseEntity<Void> deleteKitchen(@PathVariable Long id) {

		kitchenService.deleteKitchen(id);

		return ResponseEntity.noContent().build();
	}

	// Kitchen owner can see their assigned kitchens
	@GetMapping("/my")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<List<KitchenResponse>> getMyKitchens(@AuthenticationPrincipal Jwt jwt) {

		Long userId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(kitchenService.getMyKitchens(userId));
	}
}
