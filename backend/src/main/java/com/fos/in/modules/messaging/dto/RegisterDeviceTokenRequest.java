package com.fos.in.modules.messaging.dto;

import com.fos.in.modules.messaging.enums.DevicePlatform;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterDeviceTokenRequest {

	@NotBlank
	@Size(max = 2000)
	private String token;

	@NotNull
	private DevicePlatform platform;

	@Size(max = 150)
	private String deviceName;
}