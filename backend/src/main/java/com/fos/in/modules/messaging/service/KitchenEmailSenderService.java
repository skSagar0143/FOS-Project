package com.fos.in.modules.messaging.service;

public interface KitchenEmailSenderService {

	void sendEmail(Long kitchenId, String to, String subject, String body);
}