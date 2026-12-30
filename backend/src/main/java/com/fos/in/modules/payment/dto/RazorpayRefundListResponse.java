package com.fos.in.modules.payment.dto;

import java.util.List;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RazorpayRefundListResponse {

	private String entity;

	private Integer count;

	private List<RazorpayRefundResponse> items;
}
