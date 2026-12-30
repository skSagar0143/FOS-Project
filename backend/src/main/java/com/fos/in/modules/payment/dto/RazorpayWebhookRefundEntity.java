package com.fos.in.modules.payment.dto;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayWebhookRefundEntity {

	private String id;

	@JsonProperty("payment_id")
	private String paymentId;

	private Long amount;

	private String currency;

	private String status;

	@JsonProperty("created_at")
	private Long createdAt;

	private Map<String, String> notes;
	
	@JsonProperty("error_description")
	private String errorDescription;
}