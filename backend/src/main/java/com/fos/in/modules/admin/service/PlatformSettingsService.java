package com.fos.in.modules.admin.service;

import com.fos.in.modules.admin.dto.PlatformSettingsResponse;
import com.fos.in.modules.admin.dto.PlatformSettingsUpdateRequest;

public interface PlatformSettingsService {
	PlatformSettingsResponse getSettings();
	PlatformSettingsResponse updateSettings(Long adminId, PlatformSettingsUpdateRequest request);
	boolean isCustomerRegistrationEnabled();
	boolean isSupportTicketsEnabled();
}
