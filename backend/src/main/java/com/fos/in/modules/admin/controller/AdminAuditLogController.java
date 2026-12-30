package com.fos.in.modules.admin.controller;

import java.time.LocalDate;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminAuditLogResponse;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.admin.service.AdminAuditLogService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/audit-logs")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminAuditLogController {

	private final AdminAuditLogService adminAuditLogService;

	@GetMapping
	public Page<AdminAuditLogResponse> getAuditLogs(@RequestParam(required = false) String search,
			@RequestParam(required = false) AdminAuditAction action,
			@RequestParam(required = false) AdminAuditTargetType targetType,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {

		return adminAuditLogService.getAuditLogs(search, action, targetType, startDate, endDate, page, size);
	}
}