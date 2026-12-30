package com.fos.in.modules.messaging.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.messaging.entity.NotificationDelivery;
import com.fos.in.modules.messaging.enums.NotificationDeliveryStatus;

import jakarta.persistence.LockModeType;

public interface NotificationDeliveryRepository extends JpaRepository<NotificationDelivery, Long> {

	List<NotificationDelivery> findAllByStatusAndNextAttemptAtLessThanEqualOrderByCreatedAtAsc(
			NotificationDeliveryStatus status, LocalDateTime currentTime);

	Page<NotificationDelivery> findAllByStatusAndNextAttemptAtLessThanEqualOrderByCreatedAtAsc(
			NotificationDeliveryStatus status, LocalDateTime currentTime, Pageable pageable);

	List<NotificationDelivery> findAllByStatusAndUpdatedAtBefore(NotificationDeliveryStatus status,
			LocalDateTime updatedAt);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
			SELECT d
			FROM NotificationDelivery d
			WHERE d.status = :status
			  AND d.nextAttemptAt <= :currentTime
			ORDER BY d.createdAt ASC
			""")
	List<NotificationDelivery> findDueDeliveriesForUpdate(@Param("status") NotificationDeliveryStatus status,
			@Param("currentTime") LocalDateTime currentTime, Pageable pageable);
}