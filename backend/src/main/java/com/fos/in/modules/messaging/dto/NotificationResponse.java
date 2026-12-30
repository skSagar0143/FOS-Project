package com.fos.in.modules.messaging.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.messaging.enums.NotificationType;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotificationResponse {

	private Long id;
	private String title;
	private String message;
	private NotificationType type;
	private String referenceType;
	private Long referenceId;
	private boolean read;
	private LocalDateTime createdAt;
	private LocalDateTime readAt;
}