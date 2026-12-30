package com.fos.in.modules.payment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayWebhookEntity {

	private String id;

	@JsonProperty("order_id")
	private String orderId;

	private String status;

	@JsonProperty("error_description")
	private String errorDescription;
}