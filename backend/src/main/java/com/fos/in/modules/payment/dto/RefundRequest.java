package com.fos.in.modules.payment.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefundRequest {

	@DecimalMin(value = "0.01", message = "Refund amount must be greater than zero")
	@Digits(integer = 10, fraction = 2, message = "Invalid refund amount")
	private BigDecimal amount;

	@Size(max = 500, message = "Refund reason cannot exceed 500 characters")
	private String reason;
}