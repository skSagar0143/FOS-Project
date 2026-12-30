package com.fos.in.modules.support.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.support.dto.SupportTicketResponse;
import com.fos.in.modules.support.dto.SupportTicketUpdateRequest;
import com.fos.in.modules.support.enums.SupportTicketPriority;
import com.fos.in.modules.support.enums.SupportTicketStatus;
import com.fos.in.modules.support.service.SupportTicketService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/support/tickets")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminSupportTicketController {
	private final SupportTicketService supportTicketService;

	@GetMapping
	public Page<SupportTicketResponse> search(@RequestParam(required = false) String search,
			@RequestParam(required = false) SupportTicketStatus status,
			@RequestParam(required = false) SupportTicketPriority priority,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Invalid pagination parameters");
		return supportTicketService.search(search, status, priority,
				PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
	}

	@GetMapping("/{ticketId}")
	public SupportTicketResponse getDetails(@PathVariable Long ticketId) {
		return supportTicketService.getAdminDetails(ticketId);
	}

	@PatchMapping("/{ticketId}")
	public SupportTicketResponse update(@PathVariable Long ticketId, @AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody SupportTicketUpdateRequest request) {
		Long adminId = Long.valueOf(jwt.getClaim("userId").toString());
		return supportTicketService.update(ticketId, adminId, request);
	}
}
