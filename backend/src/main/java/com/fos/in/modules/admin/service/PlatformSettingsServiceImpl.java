package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.PlatformSettingsResponse;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.admin.dto.PlatformSettingsUpdateRequest;
import com.fos.in.modules.admin.entity.PlatformSettings;
import com.fos.in.modules.admin.repository.PlatformSettingsRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class PlatformSettingsServiceImpl implements PlatformSettingsService {
	private static final Long SETTINGS_ID = 1L;
	private final PlatformSettingsRepository platformSettingsRepository;
	private final UserRepository userRepository;
	private final AdminAuditLogService adminAuditLogService;

	@Override
	public PlatformSettingsResponse getSettings() {
		return map(getOrCreateDefaults());
	}

	@Override
	public PlatformSettingsResponse updateSettings(Long adminId, PlatformSettingsUpdateRequest request) {
		PlatformSettings settings = getOrCreateDefaults();
		User admin = userRepository.findById(adminId)
				.orElseThrow(() -> new IllegalArgumentException("Admin account was not found"));
		settings.setCustomerRegistrationEnabled(request.isCustomerRegistrationEnabled());
		settings.setSupportTicketsEnabled(request.isSupportTicketsEnabled());
		settings.setSupportContactEmail(normalize(request.getSupportContactEmail()));
		settings.setSupportResponseSlaHours(request.getSupportResponseSlaHours());
		settings.setUpdatedBy(admin);
		settings.setUpdatedAt(LocalDateTime.now());
		PlatformSettings saved = platformSettingsRepository.save(settings);
		adminAuditLogService.logForUser(admin, AdminAuditAction.PLATFORM_SETTINGS_UPDATED,
				AdminAuditTargetType.PLATFORM_SETTINGS, SETTINGS_ID, "Platform settings were updated.");
		return map(saved);
	}

	@Override
	public boolean isCustomerRegistrationEnabled() {
		return getOrCreateDefaults().isCustomerRegistrationEnabled();
	}

	@Override
	public boolean isSupportTicketsEnabled() {
		return getOrCreateDefaults().isSupportTicketsEnabled();
	}

	private PlatformSettings getOrCreateDefaults() {
		return platformSettingsRepository.findById(SETTINGS_ID).orElseGet(() -> platformSettingsRepository.save(
				PlatformSettings.builder().id(SETTINGS_ID).customerRegistrationEnabled(true)
						.supportTicketsEnabled(true).supportResponseSlaHours(24).updatedAt(LocalDateTime.now()).build()));
	}

	private String normalize(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}

	private PlatformSettingsResponse map(PlatformSettings settings) {
		User updater = settings.getUpdatedBy();
		return PlatformSettingsResponse.builder()
				.customerRegistrationEnabled(settings.isCustomerRegistrationEnabled())
				.supportTicketsEnabled(settings.isSupportTicketsEnabled())
				.supportContactEmail(settings.getSupportContactEmail())
				.supportResponseSlaHours(settings.getSupportResponseSlaHours())
				.updatedById(updater == null ? null : updater.getId())
				.updatedByName(updater == null ? null : updater.getFullName())
				.updatedAt(settings.getUpdatedAt()).build();
	}
}
