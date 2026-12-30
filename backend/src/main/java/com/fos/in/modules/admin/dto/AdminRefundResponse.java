package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.payment.enums.RefundStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminRefundResponse {

	private Long id;

	private Long paymentId;
	private Long orderId;
	private String orderNumber;

	private Long customerId;
	private String customerName;
	private String customerEmail;

	private String providerRefundId;
	private BigDecimal amount;
	private String currency;

	private RefundStatus refundStatus;

	private String reason;
	private String failureReason;

	private LocalDateTime processedAt;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
}