package com.fos.in.modules.report.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.order.repository.OrderItemRepository;
import com.fos.in.modules.report.dto.BestSellingFoodResponse;
import com.fos.in.modules.report.dto.OrderStatisticsResponse;
import com.fos.in.modules.report.dto.PaymentMethodReportResponse;
import com.fos.in.modules.report.dto.RevenuePeriodResponse;
import com.fos.in.modules.report.dto.RevenueReportResponse;
import com.fos.in.modules.report.projection.BestSellingFoodProjection;
import com.fos.in.modules.report.projection.PaymentMethodProjection;
import com.fos.in.modules.report.projection.RevenuePeriodProjection;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class KitchenReportServiceImpl implements KitchenReportService {

	private static final List<PaymentStatus> PAID_STATUSES = List.of(PaymentStatus.PAID, PaymentStatus.PARTIALLY_REFUNDED);

	private final CustomerOrderRepository customerOrderRepository;
	private final OrderItemRepository orderItemRepository;
	private final KitchenRepository kitchenRepository;
	private final KitchenMemberRepository kitchenMemberRepository;

	@Override
	public RevenueReportResponse getRevenueReport(Long kitchenId, Long userId, LocalDate startDate, LocalDate endDate, String groupBy) {
		validateKitchenAccess(kitchenId, userId);
		validateDates(startDate, endDate);
		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();
		String grouping = groupBy == null ? "DAILY" : groupBy.toUpperCase();
		List<RevenuePeriodProjection> projections = switch (grouping) {
			case "DAILY" -> customerOrderRepository.getKitchenDailyRevenue(kitchenId, start, end);
			case "WEEKLY" -> customerOrderRepository.getKitchenWeeklyRevenue(kitchenId, start, end);
			case "MONTHLY" -> customerOrderRepository.getKitchenMonthlyRevenue(kitchenId, start, end);
			default -> throw new IllegalArgumentException("Invalid groupBy. Allowed values: DAILY, WEEKLY, MONTHLY");
		};
		List<RevenuePeriodResponse> periods = projections.stream()
				.map(p -> new RevenuePeriodResponse(p.getPeriod(), p.getTotalOrders(), p.getRevenue())).toList();
		long paidOrders = customerOrderRepository.countByKitchenIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(
				kitchenId, start, end, PAID_STATUSES);
		BigDecimal revenue = customerOrderRepository.getGrossPaidRevenue(kitchenId, start, end, PAID_STATUSES);
		if (revenue == null) revenue = BigDecimal.ZERO;
		BigDecimal averageOrderValue = paidOrders == 0 ? BigDecimal.ZERO
				: revenue.divide(BigDecimal.valueOf(paidOrders), 2, RoundingMode.HALF_UP);
		return new RevenueReportResponse(startDate, endDate, grouping, paidOrders, revenue, averageOrderValue, periods);
	}

	@Override
	public OrderStatisticsResponse getOrderStatistics(Long kitchenId, Long userId, LocalDate startDate, LocalDate endDate) {
		validateKitchenAccess(kitchenId, userId);
		validateDates(startDate, endDate);
		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();
		long totalOrders = customerOrderRepository.countByKitchenIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(kitchenId, start, end);
		return new OrderStatisticsResponse(startDate, endDate, totalOrders,
				countOrders(kitchenId, OrderStatus.PLACED, start, end),
				countOrders(kitchenId, OrderStatus.ACCEPTED, start, end),
				countOrders(kitchenId, OrderStatus.PREPARING, start, end),
				countOrders(kitchenId, OrderStatus.READY_FOR_PICKUP, start, end),
				countOrders(kitchenId, OrderStatus.OUT_FOR_DELIVERY, start, end),
				countOrders(kitchenId, OrderStatus.DELIVERED, start, end),
				countOrders(kitchenId, OrderStatus.CANCELLED, start, end),
				countOrders(kitchenId, OrderStatus.REJECTED, start, end),
				customerOrderRepository.countByKitchenIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(
						kitchenId, start, end, PAID_STATUSES));
	}

	@Override
	public List<BestSellingFoodResponse> getBestSellingFoods(Long kitchenId, Long userId, LocalDate startDate, LocalDate endDate, int limit) {
		validateKitchenAccess(kitchenId, userId);
		validateDates(startDate, endDate);
		if (limit < 1 || limit > 100) throw new IllegalArgumentException("Limit must be between 1 and 100");
		List<BestSellingFoodProjection> projections = orderItemRepository.findBestSellingFoodsForKitchen(
				kitchenId, startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay(), PageRequest.of(0, limit));
		return projections.stream().map(p -> new BestSellingFoodResponse(p.getFoodName(), p.getQuantitySold(), p.getTotalRevenue())).toList();
	}

	@Override
	public List<PaymentMethodReportResponse> getPaymentMethodReport(Long kitchenId, Long userId, LocalDate startDate, LocalDate endDate) {
		validateKitchenAccess(kitchenId, userId);
		validateDates(startDate, endDate);
		List<PaymentMethodProjection> projections = customerOrderRepository.getKitchenPaymentMethodBreakdown(
				kitchenId, startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());
		return projections.stream().map(p -> new PaymentMethodReportResponse(p.getPaymentMethod(), p.getTotalOrders(), p.getTotalAmount())).toList();
	}

	private long countOrders(Long kitchenId, OrderStatus status, LocalDateTime start, LocalDateTime end) {
		return customerOrderRepository.countByKitchenIdAndStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(kitchenId, status, start, end);
	}

	private void validateKitchenAccess(Long kitchenId, Long userId) {
		boolean owner = kitchenRepository.existsByIdAndOwnerId(kitchenId, userId);
		boolean manager = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_MANAGER);
		if (!owner && !manager) throw new IllegalArgumentException("Kitchen not found or you do not have access");
	}

	private void validateDates(LocalDate startDate, LocalDate endDate) {
		if (startDate == null || endDate == null) throw new IllegalArgumentException("Start date and end date are required");
		if (startDate.isAfter(endDate)) throw new IllegalArgumentException("Start date cannot be after end date");
		if (startDate.plusYears(1).isBefore(endDate)) throw new IllegalArgumentException("Report date range cannot exceed one year");
	}
}
