package com.fos.in.modules.admin.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.AdminDashboardResponse;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.payment.enums.RefundStatus;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminDashboardServiceImpl implements AdminDashboardService {

	private final UserRepository userRepository;
	private final KitchenRepository kitchenRepository;
	private final CustomerOrderRepository orderRepository;
	private final PaymentRefundRepository refundRepository;

	@Override
	public AdminDashboardResponse getDashboard() {

		LocalDate today = LocalDate.now();

		LocalDateTime startOfDay = today.atStartOfDay();
		LocalDateTime startOfTomorrow = today.plusDays(1).atStartOfDay();

		BigDecimal todayPaidRevenue = orderRepository.getGrossPaidRevenue(startOfDay, startOfTomorrow,
				List.of(PaymentStatus.PAID));
		long totalRefunds = refundRepository.count();

		long pendingRefunds = refundRepository.countByRefundStatus(RefundStatus.PENDING);

		long processedRefunds = refundRepository.countByRefundStatus(RefundStatus.PROCESSED);

		long failedRefunds = refundRepository.countByRefundStatus(RefundStatus.FAILED);

		BigDecimal totalProcessedRefundAmount = refundRepository.sumRefundAmountByStatus(RefundStatus.PROCESSED);
		return AdminDashboardResponse.builder()

				// User statistics
				.totalUsers(userRepository.count()).totalCustomers(userRepository.countByRole(UserRole.CUSTOMER))
				.totalKitchenOwners(userRepository.countByRole(UserRole.KITCHEN_OWNER))
				.totalKitchenManagers(userRepository.countByRole(UserRole.KITCHEN_MANAGER))
				.totalKitchenStaff(userRepository.countByRole(UserRole.KITCHEN_STAFF))
				.totalDeliveryPersons(userRepository.countByRole(UserRole.DELIVERY_PERSON))

				.activeUsers(userRepository.countByStatus(UserStatus.ACTIVE))
				.pendingUsers(userRepository.countByStatus(UserStatus.PENDING))
				.disabledUsers(userRepository.countByStatus(UserStatus.DISABLED))
				.lockedUsers(userRepository.countByStatus(UserStatus.LOCKED))

				// Kitchen statistics
				.totalKitchens(kitchenRepository.count()).enabledKitchens(kitchenRepository.countByAdminEnabled(true))
				.suspendedKitchens(kitchenRepository.countByAdminEnabled(false))
				.openKitchens(kitchenRepository.countByIsOpen(true))
				.closedKitchens(kitchenRepository.countByIsOpen(false))

				// Overall order statistics
				.totalOrders(orderRepository.count()).placedOrders(orderRepository.countByStatus(OrderStatus.PLACED))
				.acceptedOrders(orderRepository.countByStatus(OrderStatus.ACCEPTED))
				.rejectedOrders(orderRepository.countByStatus(OrderStatus.REJECTED))
				.preparingOrders(orderRepository.countByStatus(OrderStatus.PREPARING))
				.readyForPickupOrders(orderRepository.countByStatus(OrderStatus.READY_FOR_PICKUP))
				.outForDeliveryOrders(orderRepository.countByStatus(OrderStatus.OUT_FOR_DELIVERY))
				.deliveredOrders(orderRepository.countByStatus(OrderStatus.DELIVERED))
				.cancelledOrders(orderRepository.countByStatus(OrderStatus.CANCELLED))
				// Refund statistics
				.totalRefunds(totalRefunds).pendingRefunds(pendingRefunds).processedRefunds(processedRefunds)
				.failedRefunds(failedRefunds)
				.totalProcessedRefundAmount(
						totalProcessedRefundAmount != null ? totalProcessedRefundAmount : BigDecimal.ZERO)
				// Today's statistics
				.todayOrders(orderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(startOfDay,
						startOfTomorrow))
				.todayPaidRevenue(todayPaidRevenue != null ? todayPaidRevenue : BigDecimal.ZERO)

				.build();
	}
}