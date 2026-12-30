package com.fos.in.modules.report.dto;

import java.time.LocalDate;

public record OrderStatisticsResponse(LocalDate startDate, LocalDate endDate, long totalOrders, long placedOrders,
		long acceptedOrders, long preparingOrders, long readyForPickupOrders, long outForDeliveryOrders,
		long deliveredOrders, long cancelledOrders, long rejectedOrders, long paidOrders) {
}