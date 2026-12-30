package com.fos.in.modules.admin.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.admin.enums.SecurityEventType;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SecurityEventResponse {

	private Long id;

	private Long userId;
	private String userName;
	private String userEmail;

	private SecurityEventType eventType;

	private String description;

	private String ipAddress;
	private String userAgent;

	private LocalDateTime createdAt;
}