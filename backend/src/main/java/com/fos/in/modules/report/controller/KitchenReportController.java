package com.fos.in.modules.report.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.oauth2.jwt.Jwt;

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

	private Long userId(Jwt jwt) {
		return Long.valueOf(jwt.getClaim("userId").toString());
	}

	@GetMapping("/revenue")
	public RevenueReportResponse getRevenueReport(@RequestParam Long kitchenId,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(defaultValue = "DAILY") String groupBy,
			@AuthenticationPrincipal Jwt jwt) {
		return kitchenReportService.getRevenueReport(kitchenId, userId(jwt), startDate, endDate, groupBy);
	}

	@GetMapping("/orders")
	public OrderStatisticsResponse getOrderStatistics(@RequestParam Long kitchenId,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@AuthenticationPrincipal Jwt jwt) {
		return kitchenReportService.getOrderStatistics(kitchenId, userId(jwt), startDate, endDate);
	}

	@GetMapping("/best-selling-foods")
	public List<BestSellingFoodResponse> getBestSellingFoods(@RequestParam Long kitchenId,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@RequestParam(defaultValue = "10") int limit, @AuthenticationPrincipal Jwt jwt) {
		return kitchenReportService.getBestSellingFoods(kitchenId, userId(jwt), startDate, endDate, limit);
	}

	@GetMapping("/payment-methods")
	public List<PaymentMethodReportResponse> getPaymentMethodReport(@RequestParam Long kitchenId,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
			@AuthenticationPrincipal Jwt jwt) {
		return kitchenReportService.getPaymentMethodReport(kitchenId, userId(jwt), startDate, endDate);
	}
}
