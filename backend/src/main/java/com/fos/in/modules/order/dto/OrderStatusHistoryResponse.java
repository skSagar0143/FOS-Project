package com.fos.in.modules.order.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.OrderStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OrderStatusHistoryResponse {

	private OrderStatus status;
	private String description;
	private LocalDateTime createdAt;
}