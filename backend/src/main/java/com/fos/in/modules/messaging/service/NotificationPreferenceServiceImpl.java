package com.fos.in.modules.messaging.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.dto.NotificationPreferenceResponse;
import com.fos.in.modules.messaging.dto.UpdateNotificationPreferenceRequest;
import com.fos.in.modules.messaging.entity.NotificationPreference;
import com.fos.in.modules.messaging.repository.NotificationPreferenceRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationPreferenceServiceImpl implements NotificationPreferenceService {

	private final NotificationPreferenceRepository preferenceRepository;
	private final UserRepository userRepository;

	@Override
	@Transactional(readOnly = true)
	public NotificationPreferenceResponse getMyPreferences(Long userId) {

		NotificationPreference preference = preferenceRepository.findByUserId(userId)
				.orElseGet(() -> buildDefaultPreference(userId));

		return toResponse(preference);
	}

	@Override
	public NotificationPreferenceResponse updateMyPreferences(Long userId,
			UpdateNotificationPreferenceRequest request) {

		if (request == null) {
			throw new IllegalArgumentException("Preference request is required");
		}
		if (request.getInAppEnabled() == null || request.getEmailEnabled() == null || request.getSmsEnabled() == null
				|| request.getPushEnabled() == null) {
			throw new IllegalArgumentException("All notification preferences are required");
		}
		if (request.getInAppEnabled() == null || request.getEmailEnabled() == null || request.getSmsEnabled() == null
				|| request.getPushEnabled() == null) {
			throw new IllegalArgumentException("All notification preferences are required");
		}
		NotificationPreference preference = preferenceRepository.findByUserId(userId)
				.orElseGet(() -> buildDefaultPreference(userId));

		preference.setInAppEnabled(request.getInAppEnabled());
		preference.setEmailEnabled(request.getEmailEnabled());
		preference.setSmsEnabled(request.getSmsEnabled());
		preference.setPushEnabled(request.getPushEnabled());

		return toResponse(preferenceRepository.save(preference));
	}

	private NotificationPreference buildDefaultPreference(Long userId) {

		User user = userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));

		NotificationPreference preference = new NotificationPreference();
		preference.setUser(user);

		return preference;
	}

	private NotificationPreferenceResponse toResponse(NotificationPreference preference) {

		return NotificationPreferenceResponse.builder().inAppEnabled(preference.isInAppEnabled())
				.emailEnabled(preference.isEmailEnabled()).smsEnabled(preference.isSmsEnabled())
				.pushEnabled(preference.isPushEnabled()).build();
	}
}
