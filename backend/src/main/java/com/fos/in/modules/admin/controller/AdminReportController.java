package com.fos.in.modules.admin.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.admin.dto.AdminCustomerAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminKitchenPerformanceResponse;
import com.fos.in.modules.admin.dto.AdminOrderAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminPaymentAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminRevenueReportResponse;
import com.fos.in.modules.admin.service.AdminReportService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/reports")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminReportController {

	private final AdminReportService adminReportService;

	@GetMapping("/revenue")
	public AdminRevenueReportResponse getRevenueReport(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,

			@RequestParam(defaultValue = "DAILY") String groupBy) {

		return adminReportService.getRevenueReport(startDate, endDate, groupBy);
	}

	@GetMapping("/orders")
	public AdminOrderAnalyticsResponse getOrderAnalytics(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

		return adminReportService.getOrderAnalytics(startDate, endDate);
	}

	@GetMapping("/customers")
	public AdminCustomerAnalyticsResponse getCustomerAnalytics(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

		return adminReportService.getCustomerAnalytics(startDate, endDate);
	}

	@GetMapping("/kitchens/performance")
	public List<AdminKitchenPerformanceResponse> getKitchenPerformance(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

		return adminReportService.getKitchenPerformance(startDate, endDate);
	}

	@GetMapping("/payments")
	public AdminPaymentAnalyticsResponse getPaymentAnalytics(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,

			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

		return adminReportService.getPaymentAnalytics(startDate, endDate);
	}
}