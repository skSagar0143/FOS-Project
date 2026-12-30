package com.fos.in.modules.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.payment.enums.RefundStatus;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RefundResponse {

	private Long id;

	private Long paymentId;

	private String orderNumber;

	private String providerRefundId;

	private BigDecimal amount;

	private String currency;

	private RefundStatus refundStatus;

	private String reason;

	private String failureReason;

	private LocalDateTime processedAt;

	private LocalDateTime createdAt;
}