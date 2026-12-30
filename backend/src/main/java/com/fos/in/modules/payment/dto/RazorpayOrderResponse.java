
package com.fos.in.modules.payment.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayOrderResponse {

	private String id;

	private String entity;

	private Long amount;

	private String currency;

	private String receipt;

	private String status;

	private Long created_at;
}
