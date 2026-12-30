package com.fos.in.modules.order.service;

import java.util.List;

import com.fos.in.modules.order.dto.OrderStatusHistoryResponse;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;

public interface OrderStatusHistoryService {

	void recordStatusChange(CustomerOrder order, OrderStatus status, String description);

	List<OrderStatusHistoryResponse> getOrderTimeline(Long orderId);
}