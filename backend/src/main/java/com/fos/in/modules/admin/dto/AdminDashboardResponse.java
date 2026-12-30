package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminDashboardResponse {

	// User statistics
	private long totalUsers;
	private long totalCustomers;
	private long totalKitchenOwners;
	private long totalKitchenManagers;
	private long totalKitchenStaff;
	private long totalDeliveryPersons;

	private long activeUsers;
	private long pendingUsers;
	private long disabledUsers;
	private long lockedUsers;

	// Kitchen statistics
	private long totalKitchens;
	private long enabledKitchens;
	private long suspendedKitchens;
	private long openKitchens;
	private long closedKitchens;

	// Overall order statistics
	private long totalOrders;
	private long placedOrders;
	private long acceptedOrders;
	private long rejectedOrders;
	private long preparingOrders;
	private long readyForPickupOrders;
	private long outForDeliveryOrders;
	private long deliveredOrders;
	private long cancelledOrders;
	// Refund statistics
	private long totalRefunds;
	private long pendingRefunds;
	private long processedRefunds;
	private long failedRefunds;

	private BigDecimal totalProcessedRefundAmount;
	// Today's statistics
	private long todayOrders;
	private BigDecimal todayPaidRevenue;
}