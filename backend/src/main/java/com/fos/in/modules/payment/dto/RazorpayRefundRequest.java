package com.fos.in.modules.payment.dto;

import java.util.Map;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayRefundRequest {

	private Long amount;

	private Map<String, String> notes;
}