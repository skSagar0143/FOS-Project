package com.fos.in.modules.report.projection;

import java.math.BigDecimal;

public interface BestSellingFoodProjection {

	String getFoodName();

	Long getQuantitySold();

	BigDecimal getTotalRevenue();
}