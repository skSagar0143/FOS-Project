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
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class KitchenDashboardServiceImpl implements KitchenDashboardService {

	private final CustomerOrderRepository customerOrderRepository;

	@Override
	public KitchenDashboardResponse getTodayDashboard() {

		LocalDate today = LocalDate.now();

		LocalDateTime start = today.atStartOfDay();
		LocalDateTime end = today.plusDays(1).atStartOfDay();

		long totalOrders = customerOrderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(start, end);

		long pendingOrders = countOrders(OrderStatus.PLACED, start, end);

		long preparingOrders = countOrders(OrderStatus.PREPARING, start, end);

		long readyForPickupOrders = countOrders(OrderStatus.READY_FOR_PICKUP, start, end);

		long outForDeliveryOrders = countOrders(OrderStatus.OUT_FOR_DELIVERY, start, end);

		long deliveredOrders = countOrders(OrderStatus.DELIVERED, start, end);

		long cancelledOrders = countOrders(OrderStatus.CANCELLED, start, end);

		long uniqueCustomers = customerOrderRepository.countDistinctCustomersToday(start, end);

		BigDecimal grossPaidRevenue = customerOrderRepository.getGrossPaidRevenue(start, end,
				List.of(PaymentStatus.PAID, PaymentStatus.PARTIALLY_REFUNDED));

		if (grossPaidRevenue == null) {
			grossPaidRevenue = BigDecimal.ZERO;
		}

		List<RecentOrderResponse> recentOrders = customerOrderRepository
				.findRecentOrdersToday(start, end, PageRequest.of(0, 10)).stream().map(this::mapRecentOrder).toList();

		return new KitchenDashboardResponse(today, totalOrders, pendingOrders, preparingOrders, readyForPickupOrders,
				outForDeliveryOrders, deliveredOrders, cancelledOrders, uniqueCustomers, grossPaidRevenue,
				recentOrders);
	}

	private long countOrders(OrderStatus status, LocalDateTime start, LocalDateTime end) {

		return customerOrderRepository.countByStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(status, start,
				end);
	}

	private RecentOrderResponse mapRecentOrder(RecentOrderProjection projection) {

		return new RecentOrderResponse(projection.getOrderNumber(), projection.getCustomerName(),
				projection.getStatus(), projection.getTotalAmount(), projection.getCreatedAt());
	}
}