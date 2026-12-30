package com.fos.in.modules.order.service;

import java.util.List;

import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.RejectOrderRequest;
import com.fos.in.modules.order.enums.OrderStatus;

public interface KitchenOrderService {

	List<OrderResponse> getAllOrders();

	List<OrderResponse> getOrdersByStatus(OrderStatus status);

	OrderResponse getOrderDetails(Long orderId);

	OrderResponse acceptOrder(Long orderId);

	OrderResponse rejectOrder(Long orderId, RejectOrderRequest request);

	OrderResponse startPreparation(Long orderId);

	OrderResponse markReadyForPickup(Long orderId);
}