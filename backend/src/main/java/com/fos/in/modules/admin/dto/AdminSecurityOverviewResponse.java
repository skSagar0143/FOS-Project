package com.fos.in.modules.admin.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminSecurityOverviewResponse {

	private long failedAdminLoginAttempts;

	private long suspiciousActivityEvents;

	private long adminAccountLockedEvents;

	private long totalSecurityEvents;
}