package com.fos.in.modules.report.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.report.dto.BestSellingFoodResponse;
import com.fos.in.modules.report.dto.OrderStatisticsResponse;
import com.fos.in.modules.report.dto.PaymentMethodReportResponse;
import com.fos.in.modules.report.dto.RevenueReportResponse;
import com.fos.in.modules.report.service.KitchenReportService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/reports")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER')")
public class KitchenReportController {

	private final KitchenReportService kitchenReportService;

	@GetMapping("/revenue")
	public RevenueReportResponse getRevenueReport(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,

			@RequestParam(defaultValue = "DAILY") String groupBy) {

		return kitchenReportService.getRevenueReport(startDate, endDate, groupBy);
	}

	@GetMapping("/orders")
	public OrderStatisticsResponse getOrderStatistics(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

		return kitchenReportService.getOrderStatistics(startDate, endDate);
	}

	@GetMapping("/best-selling-foods")
	public List<BestSellingFoodResponse> getBestSellingFoods(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,

			@RequestParam(defaultValue = "10") int limit) {

		return kitchenReportService.getBestSellingFoods(startDate, endDate, limit);
	}

	@GetMapping("/payment-methods")
	public List<PaymentMethodReportResponse> getPaymentMethodReport(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

		return kitchenReportService.getPaymentMethodReport(startDate, endDate);
	}
}