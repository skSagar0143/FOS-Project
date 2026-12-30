package com.fos.in.modules.admin.projection;

import java.math.BigDecimal;

public interface AdminKitchenPerformanceProjection {

	Long getKitchenId();

	String getKitchenName();

	Long getTotalOrders();

	BigDecimal getTotalRevenue();
}