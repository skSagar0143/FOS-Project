package com.fos.in.modules.dashboard.projection;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.OrderStatus;

public interface RecentOrderProjection {

	String getOrderNumber();

	String getCustomerName();

	OrderStatus getStatus();

	BigDecimal getTotalAmount();

	LocalDateTime getCreatedAt();
}