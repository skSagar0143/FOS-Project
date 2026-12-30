package com.fos.in.modules.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentAttemptResponse {

	private Long id;

	private Long paymentId;

	private String providerPaymentId;

	private PaymentStatus paymentStatus;

	private BigDecimal amount;

	private String currency;

	private String failureReason;

	private LocalDateTime attemptedAt;

	private LocalDateTime completedAt;

	private LocalDateTime createdAt;
}