package com.fos.in.modules.payment.service;

public interface RazorpayWebhookService {

	void processWebhook(String payload, String signature, String eventId);

}
