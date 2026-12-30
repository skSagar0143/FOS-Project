package com.fos.in.modules.dashboard.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record KitchenDashboardResponse(LocalDate date, long totalOrders, long pendingOrders, long preparingOrders,
		long readyForPickupOrders, long outForDeliveryOrders, long deliveredOrders, long cancelledOrders,
		long uniqueCustomers, BigDecimal grossPaidRevenue, List<RecentOrderResponse> recentOrders) {
}