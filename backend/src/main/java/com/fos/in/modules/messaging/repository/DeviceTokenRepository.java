package com.fos.in.modules.messaging.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.messaging.entity.DeviceToken;

public interface DeviceTokenRepository extends JpaRepository<DeviceToken, Long> {

	Optional<DeviceToken> findByToken(String token);

	Optional<DeviceToken> findByIdAndUserId(Long id, Long userId);

	List<DeviceToken> findAllByUserIdAndActiveTrue(Long userId);
}