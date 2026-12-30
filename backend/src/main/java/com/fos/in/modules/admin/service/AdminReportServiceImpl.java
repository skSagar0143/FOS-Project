package com.fos.in.modules.admin.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.dto.AdminCustomerAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminKitchenPerformanceResponse;
import com.fos.in.modules.admin.dto.AdminOrderAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminPaymentAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminPaymentAnalyticsResponse.PaymentStatusBreakdown;
import com.fos.in.modules.admin.dto.AdminRevenueReportResponse;
import com.fos.in.modules.admin.projection.AdminKitchenPerformanceProjection;
import com.fos.in.modules.admin.projection.AdminPaymentStatusProjection;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.payment.enums.RefundStatus;
import com.fos.in.modules.payment.repository.PaymentRefundRepository;
import com.fos.in.modules.payment.repository.PaymentRepository;
import com.fos.in.modules.report.dto.RevenuePeriodResponse;
import com.fos.in.modules.report.projection.RevenuePeriodProjection;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminReportServiceImpl implements AdminReportService {

	private static final List<PaymentStatus> PAID_STATUSES = List.of(PaymentStatus.PAID,
			PaymentStatus.PARTIALLY_REFUNDED);

	private final CustomerOrderRepository customerOrderRepository;
	private final PaymentRepository paymentRepository;
	private final PaymentRefundRepository paymentRefundRepository;
	private final UserRepository userRepository;

	@Override
	public AdminRevenueReportResponse getRevenueReport(LocalDate startDate, LocalDate endDate, String groupBy) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		String grouping = groupBy == null || groupBy.isBlank() ? "DAILY" : groupBy.trim().toUpperCase();

		List<RevenuePeriodProjection> projections = switch (grouping) {
		case "DAILY" -> customerOrderRepository.getDailyRevenue(start, end);
		case "WEEKLY" -> customerOrderRepository.getWeeklyRevenue(start, end);
		case "MONTHLY" -> customerOrderRepository.getMonthlyRevenue(start, end);
		default -> throw new IllegalArgumentException("Invalid groupBy. Allowed values: DAILY, WEEKLY, MONTHLY");
		};

		List<RevenuePeriodResponse> periods = projections.stream()
				.map(projection -> new RevenuePeriodResponse(projection.getPeriod(), projection.getTotalOrders(),
						projection.getRevenue()))
				.toList();

		long totalOrders = customerOrderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(start, end);

		long paidOrders = customerOrderRepository
				.countByCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(start, end, PAID_STATUSES);

		BigDecimal grossRevenue = zeroIfNull(customerOrderRepository.getGrossPaidRevenue(start, end, PAID_STATUSES));

		BigDecimal processedRefunds = zeroIfNull(
				paymentRefundRepository.sumRefundsForPeriod(start, end, RefundStatus.PROCESSED));

		BigDecimal netRevenue = grossRevenue.subtract(processedRefunds);

		BigDecimal averageOrderValue = paidOrders == 0 ? BigDecimal.ZERO
				: grossRevenue.divide(BigDecimal.valueOf(paidOrders), 2, RoundingMode.HALF_UP);

		return AdminRevenueReportResponse.builder().startDate(startDate).endDate(endDate).groupBy(grouping)
				.totalOrders(totalOrders).paidOrders(paidOrders).grossRevenue(grossRevenue)
				.processedRefunds(processedRefunds).netRevenue(netRevenue).averageOrderValue(averageOrderValue)
				.periods(periods).build();
	}

	@Override
	public AdminOrderAnalyticsResponse getOrderAnalytics(LocalDate startDate, LocalDate endDate) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		long totalOrders = customerOrderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(start, end);

		List<PaymentStatus> paidStatuses = PAID_STATUSES;

		long paidOrders = customerOrderRepository
				.countByCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(start, end, paidStatuses);

		List<AdminPaymentStatusProjection> paymentStatuses = paymentRepository.getAdminPaymentStatusBreakdown(start,
				end);

		long pendingPayments = paymentStatuses.stream().filter(p -> p.getPaymentStatus() == PaymentStatus.PENDING)
				.mapToLong(AdminPaymentStatusProjection::getTotalPayments).sum();

		long failedPayments = paymentStatuses.stream().filter(p -> p.getPaymentStatus() == PaymentStatus.FAILED)
				.mapToLong(AdminPaymentStatusProjection::getTotalPayments).sum();

		return AdminOrderAnalyticsResponse.builder().startDate(startDate).endDate(endDate).totalOrders(totalOrders)
				.placedOrders(countOrders(OrderStatus.PLACED, start, end))
				.acceptedOrders(countOrders(OrderStatus.ACCEPTED, start, end))
				.rejectedOrders(countOrders(OrderStatus.REJECTED, start, end))
				.preparingOrders(countOrders(OrderStatus.PREPARING, start, end))
				.readyForPickupOrders(countOrders(OrderStatus.READY_FOR_PICKUP, start, end))
				.outForDeliveryOrders(countOrders(OrderStatus.OUT_FOR_DELIVERY, start, end))
				.deliveredOrders(countOrders(OrderStatus.DELIVERED, start, end))
				.cancelledOrders(countOrders(OrderStatus.CANCELLED, start, end)).paidOrders(paidOrders)
				.pendingPayments(pendingPayments).failedPayments(failedPayments).build();
	}

	@Override
	public AdminCustomerAnalyticsResponse getCustomerAnalytics(LocalDate startDate, LocalDate endDate) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		long newCustomers = userRepository
				.countByRoleAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(UserRole.CUSTOMER, start, end);

		long repeatCustomers = customerOrderRepository.countRepeatCustomers(start, end);

		long uniqueOrderingCustomers = customerOrderRepository.countDistinctCustomersToday(start, end);

		return AdminCustomerAnalyticsResponse.builder().startDate(startDate).endDate(endDate).newCustomers(newCustomers)
				.repeatCustomers(repeatCustomers).uniqueOrderingCustomers(uniqueOrderingCustomers).build();
	}

	@Override
	public List<AdminKitchenPerformanceResponse> getKitchenPerformance(LocalDate startDate, LocalDate endDate) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		List<AdminKitchenPerformanceProjection> performances = customerOrderRepository.getAdminKitchenPerformance(start,
				end, PAID_STATUSES);

		return performances.stream()
				.map(performance -> AdminKitchenPerformanceResponse.builder().startDate(startDate).endDate(endDate)
						.kitchenId(performance.getKitchenId()).kitchenName(performance.getKitchenName())
						.totalOrders(performance.getTotalOrders())
						.totalRevenue(zeroIfNull(performance.getTotalRevenue())).build())
				.toList();
	}

	@Override
	public AdminPaymentAnalyticsResponse getPaymentAnalytics(LocalDate startDate, LocalDate endDate) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		List<PaymentStatusBreakdown> breakdown = paymentRepository.getAdminPaymentStatusBreakdown(start, end).stream()
				.map(projection -> PaymentStatusBreakdown.builder().paymentStatus(projection.getPaymentStatus().name())
						.totalPayments(projection.getTotalPayments())
						.totalAmount(zeroIfNull(projection.getTotalAmount())).build())
				.toList();

		return AdminPaymentAnalyticsResponse.builder().startDate(startDate).endDate(endDate).paymentStatuses(breakdown)
				.build();
	}

	private long countOrders(OrderStatus status, LocalDateTime start, LocalDateTime end) {

		return customerOrderRepository.countByStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(status, start,
				end);
	}

	private BigDecimal zeroIfNull(BigDecimal value) {
		return value == null ? BigDecimal.ZERO : value;
	}

	private void validateDates(LocalDate startDate, LocalDate endDate) {

		if (startDate == null || endDate == null) {
			throw new IllegalArgumentException("Start date and end date are required");
		}

		if (startDate.isAfter(endDate)) {
			throw new IllegalArgumentException("Start date cannot be after end date");
		}

		if (startDate.plusYears(1).isBefore(endDate)) {
			throw new IllegalArgumentException("Report date range cannot exceed one year");
		}
	}
}