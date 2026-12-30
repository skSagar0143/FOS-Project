package com.fos.in.modules.messaging.service;

import com.fos.in.modules.messaging.dto.NotificationPreferenceResponse;
import com.fos.in.modules.messaging.dto.UpdateNotificationPreferenceRequest;

public interface NotificationPreferenceService {

	NotificationPreferenceResponse getMyPreferences(Long userId);

	NotificationPreferenceResponse updateMyPreferences(Long userId, UpdateNotificationPreferenceRequest request);
}
