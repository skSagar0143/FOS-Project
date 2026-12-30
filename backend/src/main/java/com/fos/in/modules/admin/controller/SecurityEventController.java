package com.fos.in.modules.admin.controller;

import java.time.LocalDate;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminSecurityOverviewResponse;
import com.fos.in.modules.admin.dto.SecurityEventResponse;
import com.fos.in.modules.admin.enums.SecurityEventType;
import com.fos.in.modules.admin.service.SecurityEventService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/security-events")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SecurityEventController {

	private final SecurityEventService securityEventService;

	@GetMapping
	public Page<SecurityEventResponse> getSecurityEvents(@RequestParam(required = false) SecurityEventType eventType,

			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,

			@RequestParam(defaultValue = "0") int page,

			@RequestParam(defaultValue = "20") int size) {

		return securityEventService.getSecurityEvents(eventType, startDate, endDate, page, size);
	}

	@GetMapping("/overview")
	public AdminSecurityOverviewResponse getSecurityOverview() {

		return securityEventService.getSecurityOverview();
	}
}