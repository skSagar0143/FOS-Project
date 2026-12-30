
package com.fos.in.modules.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PaymentResponse {

	private Long id;

	private Long orderId;

	private String orderNumber;

	private PaymentMethod paymentMethod;

	private PaymentStatus paymentStatus;

	private BigDecimal amount;

	private String currency;

	private String paymentProvider;

	private String providerOrderId;

	private String providerPaymentId;

	private String failureReason;

	private LocalDateTime paidAt;

	private LocalDateTime failedAt;

	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;
}
