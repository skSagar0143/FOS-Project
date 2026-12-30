package com.fos.in.modules.messaging.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.messaging.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

	Page<Notification> findAllByRecipientIdOrderByCreatedAtDesc(Long recipientId, Pageable pageable);

	long countByRecipientIdAndReadAtIsNull(Long recipientId);

	Optional<Notification> findByIdAndRecipientId(Long id, Long recipientId);

	List<Notification> findAllByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(Long recipientId);
}