package com.fos.in.modules.messaging.controller;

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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.dto.DeviceTokenResponse;
import com.fos.in.modules.messaging.dto.RegisterDeviceTokenRequest;
import com.fos.in.modules.messaging.service.DeviceTokenService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/devices/tokens")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class DeviceTokenController {

	private final DeviceTokenService deviceTokenService;

	@PostMapping
	public ResponseEntity<DeviceTokenResponse> registerToken(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody RegisterDeviceTokenRequest request) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.status(HttpStatus.CREATED).body(deviceTokenService.registerToken(userId, request));
	}

	@GetMapping
	public ResponseEntity<List<DeviceTokenResponse>> getMyDevices(@AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.ok(deviceTokenService.getMyDevices(userId));
	}

	@DeleteMapping("/{tokenId}")
	public ResponseEntity<Void> deactivateToken(@AuthenticationPrincipal Jwt jwt, @PathVariable Long tokenId) {

		Long userId = extractUserId(jwt);

		deviceTokenService.deactivateToken(userId, tokenId);

		return ResponseEntity.noContent().build();
	}

	private Long extractUserId(Jwt jwt) {

		if (jwt == null || jwt.getClaim("userId") == null) {
			throw new IllegalStateException("Authenticated user ID is missing");
		}

		return Long.valueOf(jwt.getClaim("userId").toString());
	}
}