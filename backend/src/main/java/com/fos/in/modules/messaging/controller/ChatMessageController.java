
package com.fos.in.modules.messaging.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.dto.ChatMessageResponse;
import com.fos.in.modules.messaging.dto.SendMessageRequest;
import com.fos.in.modules.messaging.service.ChatMessageService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/orders/{orderId}/messages")
@RequiredArgsConstructor
@Validated
@PreAuthorize("isAuthenticated()")
public class ChatMessageController {

	private final ChatMessageService chatMessageService;

	@PostMapping
	public ResponseEntity<ChatMessageResponse> sendMessage(@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody SendMessageRequest request) {

		Long userId = extractUserId(jwt);

		ChatMessageResponse response = chatMessageService.sendMessage(orderId, userId, request);

		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@GetMapping
	public ResponseEntity<Page<ChatMessageResponse>> getMessages(@PathVariable Long orderId,
			@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.ok(chatMessageService.getMessages(orderId, userId, page, size));
	}

	@PutMapping("/read")
	public ResponseEntity<Void> markAsRead(@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		chatMessageService.markAsRead(orderId, userId);

		return ResponseEntity.noContent().build();
	}

	private Long extractUserId(Jwt jwt) {

		if (jwt == null || jwt.getClaim("userId") == null) {
			throw new IllegalStateException("Authenticated user ID is missing");
		}

		try {
			return Long.valueOf(jwt.getClaim("userId").toString());
		} catch (NumberFormatException exception) {
			throw new IllegalStateException("Invalid authenticated user ID", exception);
		}
	}
}
