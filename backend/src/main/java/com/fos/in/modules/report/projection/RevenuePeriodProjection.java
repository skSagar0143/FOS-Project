package com.fos.in.modules.report.projection;

import java.math.BigDecimal;

public interface RevenuePeriodProjection {

	String getPeriod();

	Long getTotalOrders();

	BigDecimal getRevenue();
}