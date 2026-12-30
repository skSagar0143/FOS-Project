package com.fos.in.modules.messaging.service;

public interface NotificationDeliveryService {

	void queueEmail(Long notificationId, String destination, String subject, String message);

	void queueKitchenEmail(Long notificationId, Long kitchenId, String destination, String subject, String message);

	void queueSms(Long notificationId, String destination, String message);

	void queuePush(Long notificationId, String deviceToken, String title, String message);
}