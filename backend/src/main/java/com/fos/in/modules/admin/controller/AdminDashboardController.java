
package com.fos.in.modules.admin.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminDashboardResponse;
import com.fos.in.modules.admin.service.AdminDashboardService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminDashboardController {

	private final AdminDashboardService adminDashboardService;

	@GetMapping
	public ResponseEntity<AdminDashboardResponse> getDashboard() {

		return ResponseEntity.ok(adminDashboardService.getDashboard());
	}
}
