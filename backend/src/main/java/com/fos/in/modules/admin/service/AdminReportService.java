package com.fos.in.modules.admin.service;

import java.time.LocalDate;
import java.util.List;

import com.fos.in.modules.admin.dto.AdminCustomerAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminKitchenPerformanceResponse;
import com.fos.in.modules.admin.dto.AdminOrderAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminPaymentAnalyticsResponse;
import com.fos.in.modules.admin.dto.AdminRevenueReportResponse;

public interface AdminReportService {

	AdminRevenueReportResponse getRevenueReport(LocalDate startDate, LocalDate endDate, String groupBy);

	AdminOrderAnalyticsResponse getOrderAnalytics(LocalDate startDate, LocalDate endDate);

	AdminCustomerAnalyticsResponse getCustomerAnalytics(LocalDate startDate, LocalDate endDate);

	List<AdminKitchenPerformanceResponse> getKitchenPerformance(LocalDate startDate, LocalDate endDate);

	AdminPaymentAnalyticsResponse getPaymentAnalytics(LocalDate startDate, LocalDate endDate);
}