package com.fos.in.modules.admin.repository;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.admin.entity.AdminAuditLog;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;

public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLog, Long> {

	@Query("""
			SELECT a FROM AdminAuditLog a
			LEFT JOIN a.actor u
			WHERE (
			    :search IS NULL
			    OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(a.description) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR CAST(a.targetId AS string) LIKE CONCAT('%', :search, '%')
			)
			AND (:action IS NULL OR a.action = :action)
			AND (:targetType IS NULL OR a.targetType = :targetType)
			AND (:startDate IS NULL OR a.createdAt >= :startDate)
			AND (:endDate IS NULL OR a.createdAt < :endDate)
			""")
	Page<AdminAuditLog> searchAuditLogs(@Param("search") String search, @Param("action") AdminAuditAction action,
			@Param("targetType") AdminAuditTargetType targetType, @Param("startDate") LocalDateTime startDate,
			@Param("endDate") LocalDateTime endDate, Pageable pageable);

	long countByAction(AdminAuditAction action);

	long countByActorId(Long actorId);
}