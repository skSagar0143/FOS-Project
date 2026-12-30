package com.fos.in.modules.support.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.ResponseEntity;

import com.fos.in.modules.support.dto.SupportTicketCreateRequest;
import com.fos.in.modules.support.dto.SupportTicketResponse;
import com.fos.in.modules.support.service.SupportTicketService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/support/tickets")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class SupportTicketController {
	private final SupportTicketService supportTicketService;

	@PostMapping
	public ResponseEntity<SupportTicketResponse> create(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody SupportTicketCreateRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(supportTicketService.create(userId(jwt), request));
	}

	@GetMapping("/mine")
	public Page<SupportTicketResponse> getMine(@AuthenticationPrincipal Jwt jwt,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Invalid pagination parameters");
		return supportTicketService.getMine(userId(jwt),
				PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
	}

	private Long userId(Jwt jwt) {
		try {
			return Long.valueOf(jwt.getClaim("userId").toString());
		} catch (Exception exception) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user ID is missing");
		}
	}
}
