package com.fos.in.modules.messaging.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.dto.NotificationResponse;
import com.fos.in.modules.messaging.service.NotificationService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class NotificationController {

	private final NotificationService notificationService;

	@GetMapping
	public ResponseEntity<Page<NotificationResponse>> getMyNotifications(@AuthenticationPrincipal Jwt jwt,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.ok(notificationService.getMyNotifications(userId, page, size));
	}

	@GetMapping("/unread-count")
	public ResponseEntity<Long> getUnreadCount(@AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.ok(notificationService.getUnreadCount(userId));
	}

	@PatchMapping("/{notificationId}/read")
	public ResponseEntity<Void> markAsRead(@PathVariable Long notificationId, @AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		notificationService.markAsRead(notificationId, userId);

		return ResponseEntity.noContent().build();
	}

	@PatchMapping("/read-all")
	public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		notificationService.markAllAsRead(userId);

		return ResponseEntity.noContent().build();
	}

	private Long extractUserId(Jwt jwt) {

		if (jwt == null || jwt.getClaim("userId") == null) {
			throw new IllegalStateException("Authenticated user ID is missing");
		}

		return Long.valueOf(jwt.getClaim("userId").toString());
	}
}