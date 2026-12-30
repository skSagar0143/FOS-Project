package com.fos.in.modules.payment.service;

public interface RazorpayWebhookSignatureService {

	boolean verifyWebhookSignature(String payload, String razorpaySignature);
}