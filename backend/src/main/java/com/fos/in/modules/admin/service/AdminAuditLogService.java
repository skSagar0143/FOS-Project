package com.fos.in.modules.admin.service;

import java.time.LocalDate;

import org.springframework.data.domain.Page;

import com.fos.in.modules.admin.dto.AdminAuditLogResponse;
import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;
import com.fos.in.modules.user.entity.User;

public interface AdminAuditLogService {

	void log(AdminAuditAction action, AdminAuditTargetType targetType, Long targetId, String description);

	Page<AdminAuditLogResponse> getAuditLogs(String search, AdminAuditAction action, AdminAuditTargetType targetType,
			LocalDate startDate, LocalDate endDate, int page, int size);

	void logForUser(User actor, AdminAuditAction action, AdminAuditTargetType targetType, Long targetId,
			String description);
}