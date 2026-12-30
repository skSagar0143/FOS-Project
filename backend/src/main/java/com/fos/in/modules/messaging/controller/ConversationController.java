
package com.fos.in.modules.messaging.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.dto.ConversationResponse;
import com.fos.in.modules.messaging.service.ConversationService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class ConversationController {

	private final ConversationService conversationService;

	@GetMapping
	public ResponseEntity<List<ConversationResponse>> getMyConversations(@AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.ok(conversationService.getMyConversations(userId));
	}

	@GetMapping("/orders/{orderId}")
	public ResponseEntity<ConversationResponse> getConversationDetails(@PathVariable Long orderId,
			@AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		return ResponseEntity.ok(conversationService.getConversationDetails(orderId, userId));
	}

	@PatchMapping("/orders/{orderId}/close")
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	public ResponseEntity<Void> closeConversation(@PathVariable Long orderId, @AuthenticationPrincipal Jwt jwt) {

		Long userId = extractUserId(jwt);

		conversationService.closeConversation(orderId, userId);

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
