package com.fos.in.modules.dashboard.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.dashboard.dto.KitchenDashboardResponse;
import com.fos.in.modules.dashboard.service.KitchenDashboardService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER')")
public class KitchenDashboardController {

	private final KitchenDashboardService kitchenDashboardService;

	@GetMapping("/today")
	public KitchenDashboardResponse getTodayDashboard() {
		return kitchenDashboardService.getTodayDashboard();
	}
}