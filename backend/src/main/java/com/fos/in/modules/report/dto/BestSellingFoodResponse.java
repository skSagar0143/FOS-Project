package com.fos.in.modules.report.dto;

import java.math.BigDecimal;

public record BestSellingFoodResponse(String foodName, Long quantitySold, BigDecimal totalRevenue) {
}