package com.fos.in.modules.admin.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.admin.enums.AdminAuditAction;
import com.fos.in.modules.admin.enums.AdminAuditTargetType;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminAuditLogResponse {

	private Long id;

	private Long actorId;
	private String actorName;
	private String actorEmail;

	private AdminAuditAction action;

	private AdminAuditTargetType targetType;
	private Long targetId;

	private String description;

	private String ipAddress;
	private String userAgent;

	private LocalDateTime createdAt;
}