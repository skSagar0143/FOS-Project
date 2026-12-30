package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.enums.RefundStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminPaymentDetailResponse {

	private Long id;

	private Long orderId;
	private String orderNumber;
	private String orderStatus;

	private Long customerId;
	private String customerName;
	private String customerEmail;
	private String customerPhone;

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

	private List<RefundInfo> refunds;

	@Getter
	@Builder
	public static class RefundInfo {

		private Long id;
		private String providerRefundId;
		private BigDecimal amount;
		private String currency;
		private RefundStatus refundStatus;
		private String reason;
		private String failureReason;
		private LocalDateTime processedAt;
		private LocalDateTime createdAt;
	}
}