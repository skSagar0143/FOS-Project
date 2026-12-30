package com.fos.in.modules.messaging.service;

import java.util.List;

import com.fos.in.modules.messaging.dto.DeviceTokenResponse;
import com.fos.in.modules.messaging.dto.RegisterDeviceTokenRequest;

public interface DeviceTokenService {

	DeviceTokenResponse registerToken(Long userId, RegisterDeviceTokenRequest request);

	List<DeviceTokenResponse> getMyDevices(Long userId);

	void deactivateToken(Long userId, Long tokenId);

	void deactivateByToken(String token);
}