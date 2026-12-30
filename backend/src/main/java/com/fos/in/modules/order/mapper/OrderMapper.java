package com.fos.in.modules.order.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.order.dto.OrderItemResponse;
import com.fos.in.modules.order.dto.OrderResponse;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.entity.OrderItem;

@Component
public class OrderMapper {

	public OrderItemResponse toItemResponse(OrderItem item) {
		return OrderItemResponse.builder().id(item.getId()).foodItemId(item.getFoodItem().getId())
				.foodName(item.getFoodName()).quantity(item.getQuantity()).unitPrice(item.getUnitPrice())
				.totalPrice(item.getTotalPrice()).build();
	}

	public OrderResponse toResponse(CustomerOrder order) {
		return OrderResponse.builder().id(order.getId()).orderNumber(order.getOrderNumber()).status(order.getStatus())
				.paymentMethod(order.getPaymentMethod()).paymentStatus(order.getPaymentStatus())
				.customerName(order.getCustomer().getFullName()).customerEmail(order.getCustomer().getEmail())
				.customerPhone(order.getCustomer().getPhone())
				.items(order.getItems().stream().map(this::toItemResponse).toList())
				.deliveryName(order.getDeliveryName()).deliveryPhone(order.getDeliveryPhone())
				.deliveryDistanceKm(order.getDeliveryDistanceKm()).freeDeliveryApplied(order.getFreeDeliveryApplied())
				.addressLine1(order.getAddressLine1()).addressLine2(order.getAddressLine2())
				.landmark(order.getLandmark()).city(order.getCity()).state(order.getState()).pincode(order.getPincode())
				.subtotal(order.getSubtotal()).deliveryFee(order.getDeliveryFee()).taxAmount(order.getTaxAmount())
				.couponCode(order.getCouponCode()).discountAmount(order.getDiscountAmount())
				.totalAmount(order.getTotalAmount()).customerNote(order.getCustomerNote())
				.cancellationReason(order.getCancellationReason()).acceptedAt(order.getAcceptedAt())
				.deliveredAt(order.getDeliveredAt()).cancelledAt(order.getCancelledAt()).createdAt(order.getCreatedAt())
				.updatedAt(order.getUpdatedAt()).build();
	}
}
