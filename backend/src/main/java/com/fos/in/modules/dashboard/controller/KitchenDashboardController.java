
package com.fos.in.modules.dashboard.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.dashboard.dto.KitchenDashboardResponse;
import com.fos.in.modules.dashboard.service.KitchenDashboardService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.oauth2.jwt.Jwt;

@RestController
@RequestMapping("/api/kitchen/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER', 'KITCHEN_STAFF')")
public class KitchenDashboardController {

	private final KitchenDashboardService kitchenDashboardService;

	@GetMapping("/today")
	public KitchenDashboardResponse getTodayDashboard(@RequestParam Long kitchenId, @AuthenticationPrincipal Jwt jwt) {

		Long userId = Long.valueOf(jwt.getClaim("userId").toString());

		return kitchenDashboardService.getTodayDashboard(kitchenId, userId);
	}
}
