package com.fos.in.modules.order.service;

import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.RejectOrderRequest;
import com.fos.in.modules.order.enums.OrderStatus;

public interface KitchenOrderService {

	List<OrderResponse> getOrders(Long kitchenId, Long userId, OrderStatus status, String search,
			LocalDateTime startDate, LocalDateTime endDate);

	OrderResponse getOrderDetails(Long kitchenId, Long orderId, Long userId);

	OrderResponse acceptOrder(Long kitchenId, Long orderId, Long userId);

	OrderResponse rejectOrder(Long kitchenId, Long orderId, Long userId, RejectOrderRequest request);

	OrderResponse startPreparation(Long kitchenId, Long orderId, Long userId);

	OrderResponse markReadyForPickup(Long kitchenId, Long orderId, Long userId);
}
