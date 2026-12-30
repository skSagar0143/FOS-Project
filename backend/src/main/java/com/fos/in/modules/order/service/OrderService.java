package com.fos.in.modules.order.service;

import org.springframework.data.domain.Page;

import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.dto.OrderTrackingResponse;
import com.fos.in.modules.order.dto.PlaceOrderRequest;

public interface OrderService {

	OrderResponse placeOrder(Long customerId, PlaceOrderRequest request);

	OrderResponse getOrder(Long customerId, Long orderId);

	OrderResponse getOrderByNumber(Long customerId, String orderNumber);

	Page<OrderResponse> getCustomerOrders(Long customerId, int page, int size);

	OrderResponse cancelOrder(Long customerId, Long orderId);

	CartResponse reorder(Long customerId, Long orderId);

	OrderTrackingResponse getOrderTracking(Long customerId, Long orderId);
}
