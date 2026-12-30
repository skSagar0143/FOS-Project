package com.fos.in.modules.messaging.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.messaging.entity.NotificationPreference;

public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, Long> {

	Optional<NotificationPreference> findByUserId(Long userId);
}
