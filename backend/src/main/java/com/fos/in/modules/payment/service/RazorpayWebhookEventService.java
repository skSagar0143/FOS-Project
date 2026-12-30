package com.fos.in.modules.payment.service;

public interface RazorpayWebhookEventService {

	void registerEvent(String eventId, String eventType);

	void removeEvent(String eventId);
}