
package com.fos.in.modules.payment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayPaymentResponse {

	private String id;

	private String entity;

	private Long amount;

	private String currency;

	@JsonProperty("order_id")
	private String orderId;

	private String status;

	private Boolean captured;

	@JsonProperty("created_at")
	private Long createdAt;
}
