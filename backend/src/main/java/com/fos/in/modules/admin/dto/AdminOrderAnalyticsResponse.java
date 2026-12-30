package com.fos.in.modules.admin.dto;

import java.time.LocalDate;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminOrderAnalyticsResponse {

	private LocalDate startDate;
	private LocalDate endDate;

	private long totalOrders;

	private long placedOrders;
	private long acceptedOrders;
	private long rejectedOrders;
	private long preparingOrders;
	private long readyForPickupOrders;
	private long outForDeliveryOrders;
	private long deliveredOrders;
	private long cancelledOrders;

	private long paidOrders;
	private long pendingPayments;
	private long failedPayments;
}