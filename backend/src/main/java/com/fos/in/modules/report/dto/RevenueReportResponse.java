package com.fos.in.modules.report.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record RevenueReportResponse(LocalDate startDate, LocalDate endDate, String groupBy, long totalPaidOrders,
		BigDecimal grossPaidRevenue, BigDecimal averageOrderValue, List<RevenuePeriodResponse> periods) {
}