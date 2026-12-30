package com.fos.in.modules.messaging.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.messaging.enums.DevicePlatform;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeviceTokenResponse {

	private Long id;
	private DevicePlatform platform;
	private String deviceName;
	private boolean active;
	private LocalDateTime lastUsedAt;
	private LocalDateTime createdAt;
}