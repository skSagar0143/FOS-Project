
package com.fos.in.modules.messaging.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.dto.KitchenEmailConfigurationRequest;
import com.fos.in.modules.messaging.dto.KitchenEmailConfigurationResponse;
import com.fos.in.modules.messaging.dto.KitchenEmailTestResponse;
import com.fos.in.modules.messaging.service.KitchenEmailConfigurationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/email-configuration")
@RequiredArgsConstructor
@PreAuthorize("hasRole('KITCHEN_OWNER')")
public class KitchenEmailConfigurationController {

	private final KitchenEmailConfigurationService configurationService;

	@PutMapping
	public ResponseEntity<KitchenEmailConfigurationResponse> saveConfiguration(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody KitchenEmailConfigurationRequest request) {

		Long userId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(configurationService.saveConfiguration(userId, request));
	}

	@GetMapping
	public ResponseEntity<KitchenEmailConfigurationResponse> getConfiguration(@AuthenticationPrincipal Jwt jwt) {

		Long userId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(configurationService.getConfiguration(userId));
	}

	@PostMapping("/test")
	public ResponseEntity<KitchenEmailTestResponse> testEmail(@AuthenticationPrincipal Jwt jwt) {

		Long userId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(configurationService.testEmail(userId));
	}
}
