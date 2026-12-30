package com.fos.in.modules.report.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
import com.fos.in.modules.report.service.KitchenReportService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class KitchenReportServiceImpl implements KitchenReportService {

	private static final List<PaymentStatus> PAID_STATUSES = List.of(PaymentStatus.PAID,
			PaymentStatus.PARTIALLY_REFUNDED);

	private final CustomerOrderRepository customerOrderRepository;
	private final OrderItemRepository orderItemRepository;

	@Override
	public RevenueReportResponse getRevenueReport(LocalDate startDate, LocalDate endDate, String groupBy) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		String grouping = groupBy == null ? "DAILY" : groupBy.toUpperCase();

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

		long paidOrders = customerOrderRepository
				.countByCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(start, end, PAID_STATUSES);

		BigDecimal revenue = customerOrderRepository.getGrossPaidRevenue(start, end, PAID_STATUSES);

		if (revenue == null) {
			revenue = BigDecimal.ZERO;
		}

		BigDecimal averageOrderValue = paidOrders == 0 ? BigDecimal.ZERO
				: revenue.divide(BigDecimal.valueOf(paidOrders), 2, RoundingMode.HALF_UP);

		return new RevenueReportResponse(startDate, endDate, grouping, paidOrders, revenue, averageOrderValue, periods);
	}

	@Override
	public OrderStatisticsResponse getOrderStatistics(LocalDate startDate, LocalDate endDate) {

		validateDates(startDate, endDate);

		LocalDateTime start = startDate.atStartOfDay();
		LocalDateTime end = endDate.plusDays(1).atStartOfDay();

		long totalOrders = customerOrderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(start, end);

		return new OrderStatisticsResponse(startDate, endDate, totalOrders, countOrders(OrderStatus.PLACED, start, end),
				countOrders(OrderStatus.ACCEPTED, start, end), countOrders(OrderStatus.PREPARING, start, end),
				countOrders(OrderStatus.READY_FOR_PICKUP, start, end),
				countOrders(OrderStatus.OUT_FOR_DELIVERY, start, end), countOrders(OrderStatus.DELIVERED, start, end),
				countOrders(OrderStatus.CANCELLED, start, end), countOrders(OrderStatus.REJECTED, start, end),
				customerOrderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(start,
						end, PAID_STATUSES));
	}

	@Override
	public List<BestSellingFoodResponse> getBestSellingFoods(LocalDate startDate, LocalDate endDate, int limit) {

		validateDates(startDate, endDate);

		if (limit < 1 || limit > 100) {
			throw new IllegalArgumentException("Limit must be between 1 and 100");
		}

		List<BestSellingFoodProjection> projections = orderItemRepository.findBestSellingFoods(startDate.atStartOfDay(),
				endDate.plusDays(1).atStartOfDay(), PageRequest.of(0, limit));

		return projections.stream().map(projection -> new BestSellingFoodResponse(projection.getFoodName(),
				projection.getQuantitySold(), projection.getTotalRevenue())).toList();
	}

	@Override
	public List<PaymentMethodReportResponse> getPaymentMethodReport(LocalDate startDate, LocalDate endDate) {

		validateDates(startDate, endDate);

		List<PaymentMethodProjection> projections = customerOrderRepository
				.getPaymentMethodBreakdown(startDate.atStartOfDay(), endDate.plusDays(1).atStartOfDay());

		return projections.stream().map(projection -> new PaymentMethodReportResponse(projection.getPaymentMethod(),
				projection.getTotalOrders(), projection.getTotalAmount())).toList();
	}

	private long countOrders(OrderStatus status, LocalDateTime start, LocalDateTime end) {

		return customerOrderRepository.countByStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(status, start,
				end);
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