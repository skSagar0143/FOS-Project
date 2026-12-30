package com.fos.in.modules.payment.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayWebhookPayload {

	private RazorpayWebhookPayment payment;
	private RazorpayWebhookRefund refund;
}