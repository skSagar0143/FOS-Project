package com.fos.in.modules.report.dto;

import java.math.BigDecimal;

public record RevenuePeriodResponse(String period, Long totalOrders, BigDecimal revenue) {
}