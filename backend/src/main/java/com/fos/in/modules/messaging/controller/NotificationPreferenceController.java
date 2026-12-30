package com.fos.in.modules.messaging.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.dto.NotificationPreferenceResponse;
import com.fos.in.modules.messaging.dto.UpdateNotificationPreferenceRequest;
import com.fos.in.modules.messaging.service.NotificationPreferenceService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/notifications/preferences")
@RequiredArgsConstructor
@Validated
public class NotificationPreferenceController {

	private final NotificationPreferenceService preferenceService;

	@GetMapping
	public ResponseEntity<NotificationPreferenceResponse> getMyPreferences(@AuthenticationPrincipal Jwt jwt) {

		Long userId = jwt.getClaim("userId");

		return ResponseEntity.ok(preferenceService.getMyPreferences(userId));
	}

	@PatchMapping
	public ResponseEntity<NotificationPreferenceResponse> updateMyPreferences(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody UpdateNotificationPreferenceRequest request) {

		Long userId = jwt.getClaim("userId");

		return ResponseEntity.ok(preferenceService.updateMyPreferences(userId, request));
	}
}
