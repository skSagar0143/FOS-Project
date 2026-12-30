package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminPaymentAnalyticsResponse {

	private LocalDate startDate;
	private LocalDate endDate;

	private List<PaymentStatusBreakdown> paymentStatuses;

	@Getter
	@Builder
	public static class PaymentStatusBreakdown {

		private String paymentStatus;
		private long totalPayments;
		private BigDecimal totalAmount;
	}
}