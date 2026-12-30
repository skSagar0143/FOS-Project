package com.fos.in.modules.admin.service;

import java.time.LocalDateTime;

import org.springframework.data.domain.Page;

import com.fos.in.modules.admin.dto.AdminOrderDetailResponse;
import com.fos.in.modules.admin.dto.AdminOrderResponse;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

public interface AdminOrderService {

	Page<AdminOrderResponse> searchOrders(String search, OrderStatus orderStatus, PaymentStatus paymentStatus,
			PaymentMethod paymentMethod, LocalDateTime startDate, LocalDateTime endDate, int page, int size,
			String sortBy, String direction);

	AdminOrderDetailResponse getOrderDetails(Long orderId);

	Page<AdminOrderResponse> getDelayedOrders(long olderThanMinutes, int page, int size);
}