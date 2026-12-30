package com.fos.in.modules.messaging.service;

import org.springframework.data.domain.Page;

import com.fos.in.modules.messaging.dto.NotificationResponse;
import com.fos.in.modules.messaging.enums.NotificationType;

public interface NotificationService {

	NotificationResponse createNotification(Long recipientId, String title, String message, NotificationType type,
			String referenceType, Long referenceId);

	Page<NotificationResponse> getMyNotifications(Long userId, int page, int size);

	long getUnreadCount(Long userId);

	void markAsRead(Long notificationId, Long userId);

	void markAllAsRead(Long userId);
}