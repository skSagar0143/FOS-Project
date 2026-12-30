package com.fos.in.modules.messaging.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotificationPreferenceResponse {

	private boolean inAppEnabled;
	private boolean emailEnabled;
	private boolean smsEnabled;
	private boolean pushEnabled;
}
