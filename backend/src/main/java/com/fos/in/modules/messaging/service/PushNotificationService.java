package com.fos.in.modules.messaging.service;

public interface PushNotificationService {

	void sendPush(String deviceToken, String title, String message);
}