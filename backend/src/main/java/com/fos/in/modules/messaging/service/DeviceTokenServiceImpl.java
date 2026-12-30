package com.fos.in.modules.messaging.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.dto.DeviceTokenResponse;
import com.fos.in.modules.messaging.dto.RegisterDeviceTokenRequest;
import com.fos.in.modules.messaging.entity.DeviceToken;
import com.fos.in.modules.messaging.repository.DeviceTokenRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class DeviceTokenServiceImpl implements DeviceTokenService {

	private final DeviceTokenRepository deviceTokenRepository;
	private final UserRepository userRepository;

	@Override
	public DeviceTokenResponse registerToken(Long userId, RegisterDeviceTokenRequest request) {

		if (request == null) {
			throw new IllegalArgumentException("Device token request is required");
		}

		if (request.getToken() == null || request.getToken().isBlank() || request.getPlatform() == null) {
			throw new IllegalArgumentException("Token and platform are required");
		}

		User user = userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));

		DeviceToken deviceToken = deviceTokenRepository.findByToken(request.getToken()).orElseGet(DeviceToken::new);

		// A token can belong to only one active account.
		deviceToken.setUser(user);
		deviceToken.setToken(request.getToken());
		deviceToken.setPlatform(request.getPlatform());
		deviceToken.setDeviceName(request.getDeviceName());
		deviceToken.setActive(true);

		return toResponse(deviceTokenRepository.save(deviceToken));
	}

	@Override
	@Transactional(readOnly = true)
	public List<DeviceTokenResponse> getMyDevices(Long userId) {

		return deviceTokenRepository.findAllByUserIdAndActiveTrue(userId).stream().map(this::toResponse).toList();
	}

	@Override
	public void deactivateToken(Long userId, Long tokenId) {

		DeviceToken deviceToken = deviceTokenRepository.findByIdAndUserId(tokenId, userId)
				.orElseThrow(() -> new IllegalArgumentException("Device token not found"));

		deviceToken.setActive(false);
		deviceTokenRepository.save(deviceToken);
	}

	private DeviceTokenResponse toResponse(DeviceToken token) {

		return DeviceTokenResponse.builder().id(token.getId()).platform(token.getPlatform())
				.deviceName(token.getDeviceName()).active(token.isActive()).lastUsedAt(token.getLastUsedAt())
				.createdAt(token.getCreatedAt()).build();
	}

	@Override
	public void deactivateByToken(String token) {

		if (token == null || token.isBlank()) {
			return;
		}

		deviceTokenRepository.findByToken(token).ifPresent(deviceToken -> {

			if (deviceToken.isActive()) {
				deviceToken.setActive(false);
				deviceTokenRepository.save(deviceToken);
			}
		});
	}
}