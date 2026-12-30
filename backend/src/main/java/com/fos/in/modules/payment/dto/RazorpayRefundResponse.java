package com.fos.in.modules.payment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayRefundResponse {

	private String id;

	private String entity;

	@JsonProperty("payment_id")
	private String paymentId;

	private Long amount;

	private String currency;

	private String status;

	@JsonProperty("created_at")
	private Long createdAt;
}