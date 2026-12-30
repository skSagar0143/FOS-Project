package com.fos.in.modules.admin.repository;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.admin.entity.SecurityEvent;
import com.fos.in.modules.admin.enums.SecurityEventType;

public interface SecurityEventRepository extends JpaRepository<SecurityEvent, Long> {

	long countByUserIdAndEventTypeAndCreatedAtGreaterThanEqual(Long userId, SecurityEventType eventType,
			LocalDateTime startDate);

	Page<SecurityEvent> findAllByOrderByCreatedAtDesc(Pageable pageable);

	Page<SecurityEvent> findAllByEventTypeOrderByCreatedAtDesc(SecurityEventType eventType, Pageable pageable);

	@Query("""
			SELECT s FROM SecurityEvent s
			WHERE (:eventType IS NULL OR s.eventType = :eventType)
			AND (:startDate IS NULL OR s.createdAt >= :startDate)
			AND (:endDate IS NULL OR s.createdAt < :endDate)
			ORDER BY s.createdAt DESC
			""")
	Page<SecurityEvent> searchSecurityEvents(@Param("eventType") SecurityEventType eventType,
			@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate, Pageable pageable);

	long countByEventType(SecurityEventType eventType);

	long countByCreatedAtGreaterThanEqual(LocalDateTime startDate);

	long countByEventTypeAndCreatedAtGreaterThanEqual(SecurityEventType eventType, LocalDateTime startDate);

}