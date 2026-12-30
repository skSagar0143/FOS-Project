
package com.fos.in.modules.dashboard.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.dashboard.dto.KitchenDashboardResponse;
import com.fos.in.modules.dashboard.dto.RecentOrderResponse;
import com.fos.in.modules.dashboard.projection.RecentOrderProjection;
import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class KitchenDashboardServiceImpl implements KitchenDashboardService {

	private final CustomerOrderRepository customerOrderRepository;
	private final KitchenRepository kitchenRepository;
	private final KitchenMemberRepository kitchenMemberRepository;

	@Override
	public KitchenDashboardResponse getTodayDashboard(Long kitchenId, Long userId) {

		// Verify kitchen exists and user has access.
		boolean isOwner = kitchenRepository.existsByIdAndOwnerId(kitchenId, userId);

		boolean isActiveManager = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_MANAGER);
		boolean isActiveStaff = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_STAFF);

		if (!isOwner && !isActiveManager && !isActiveStaff) {
			throw new org.springframework.security.access.AccessDeniedException(
					"You do not have access to this kitchen dashboard.");
		}

		LocalDate today = LocalDate.now();
		LocalDateTime start = today.atStartOfDay();
		LocalDateTime end = today.plusDays(1).atStartOfDay();

		long totalOrders = customerOrderRepository
				.countByKitchenIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(kitchenId, start, end);

		long pendingOrders = countOrders(kitchenId, OrderStatus.PLACED, start, end);
		long preparingOrders = countOrders(kitchenId, OrderStatus.PREPARING, start, end);
		long readyForPickupOrders = countOrders(kitchenId, OrderStatus.READY_FOR_PICKUP, start, end);
		long outForDeliveryOrders = countOrders(kitchenId, OrderStatus.OUT_FOR_DELIVERY, start, end);
		long deliveredOrders = countOrders(kitchenId, OrderStatus.DELIVERED, start, end);
		long cancelledOrders = countOrders(kitchenId, OrderStatus.CANCELLED, start, end);

		long uniqueCustomers = customerOrderRepository.countDistinctCustomersToday(kitchenId, start, end);

		BigDecimal grossPaidRevenue = customerOrderRepository.getGrossPaidRevenue(kitchenId, start, end,
				List.of(PaymentStatus.PAID, PaymentStatus.PARTIALLY_REFUNDED));

		if (grossPaidRevenue == null) {
			grossPaidRevenue = BigDecimal.ZERO;
		}

		List<RecentOrderResponse> recentOrders = customerOrderRepository
				.findRecentOrdersToday(kitchenId, start, end, PageRequest.of(0, 10)).stream().map(this::mapRecentOrder)
				.toList();

		return new KitchenDashboardResponse(today, totalOrders, pendingOrders, preparingOrders, readyForPickupOrders,
				outForDeliveryOrders, deliveredOrders, cancelledOrders, uniqueCustomers, grossPaidRevenue,
				recentOrders);
	}

	private long countOrders(Long kitchenId, OrderStatus status, LocalDateTime start, LocalDateTime end) {

		return customerOrderRepository.countByKitchenIdAndStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
				kitchenId, status, start, end);
	}

	private RecentOrderResponse mapRecentOrder(RecentOrderProjection projection) {

		return new RecentOrderResponse(projection.getOrderNumber(), projection.getCustomerName(),
				projection.getStatus(), projection.getTotalAmount(), projection.getCreatedAt());
	}
}
