package com.fos.in.modules.report.dto;

import java.math.BigDecimal;

import com.fos.in.modules.order.enums.PaymentMethod;

public record PaymentMethodReportResponse(PaymentMethod paymentMethod, Long totalOrders, BigDecimal totalAmount) {
}