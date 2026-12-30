package com.fos.in.modules.dashboard.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.OrderStatus;

public record RecentOrderResponse(String orderNumber, String customerName, OrderStatus status, BigDecimal totalAmount,
		LocalDateTime createdAt) {
}