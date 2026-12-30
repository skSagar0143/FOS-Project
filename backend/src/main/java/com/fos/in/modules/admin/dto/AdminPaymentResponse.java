package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminPaymentResponse {

	private Long id;
	private Long orderId;
	private String orderNumber;

	private Long customerId;
	private String customerName;
	private String customerEmail;

	private PaymentMethod paymentMethod;
	private PaymentStatus paymentStatus;

	private BigDecimal amount;
	private String currency;

	private String paymentProvider;
	private String providerOrderId;
	private String providerPaymentId;

	private LocalDateTime paidAt;
	private LocalDateTime failedAt;
	private LocalDateTime createdAt;
}