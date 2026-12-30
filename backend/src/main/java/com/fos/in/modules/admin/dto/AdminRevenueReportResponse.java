package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.fos.in.modules.report.dto.RevenuePeriodResponse;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminRevenueReportResponse {

	private LocalDate startDate;
	private LocalDate endDate;
	private String groupBy;

	private long totalOrders;
	private long paidOrders;

	private BigDecimal grossRevenue;
	private BigDecimal processedRefunds;
	private BigDecimal netRevenue;
	private BigDecimal averageOrderValue;

	private List<RevenuePeriodResponse> periods;
}