
package com.fos.in.modules.payment.dto;

import java.util.Map;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class RazorpayOrderRequest {

	private Long amount;

	private String currency;

	private String receipt;

	private Map<String, String> notes;
}
