package com.fos.in.modules.messaging.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateNotificationPreferenceRequest {

	@NotNull
	private Boolean inAppEnabled;

	@NotNull
	private Boolean emailEnabled;

	@NotNull
	private Boolean smsEnabled;

	@NotNull
	private Boolean pushEnabled;
}
