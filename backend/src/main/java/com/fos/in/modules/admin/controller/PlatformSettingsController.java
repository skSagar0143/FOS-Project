package com.fos.in.modules.admin.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.PlatformSettingsResponse;
import com.fos.in.modules.admin.dto.PlatformSettingsUpdateRequest;
import com.fos.in.modules.admin.service.PlatformSettingsService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/platform-settings")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class PlatformSettingsController {
	private final PlatformSettingsService platformSettingsService;

	@GetMapping
	public PlatformSettingsResponse getSettings() {
		return platformSettingsService.getSettings();
	}

	@PutMapping
	public PlatformSettingsResponse updateSettings(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody PlatformSettingsUpdateRequest request) {
		Long adminId = Long.valueOf(jwt.getClaim("userId").toString());
		return platformSettingsService.updateSettings(adminId, request);
	}
}
