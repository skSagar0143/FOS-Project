package com.fos.in.modules.report.service;

import java.time.LocalDate;
import java.util.List;

import com.fos.in.modules.report.dto.BestSellingFoodResponse;
import com.fos.in.modules.report.dto.OrderStatisticsResponse;
import com.fos.in.modules.report.dto.PaymentMethodReportResponse;
import com.fos.in.modules.report.dto.RevenueReportResponse;

public interface KitchenReportService {

	RevenueReportResponse getRevenueReport(LocalDate startDate, LocalDate endDate, String groupBy);

	OrderStatisticsResponse getOrderStatistics(LocalDate startDate, LocalDate endDate);

	List<BestSellingFoodResponse> getBestSellingFoods(LocalDate startDate, LocalDate endDate, int limit);

	List<PaymentMethodReportResponse> getPaymentMethodReport(LocalDate startDate, LocalDate endDate);
}