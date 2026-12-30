package com.fos.in.modules.order.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OrderResponse {

	private Long id;
	private String orderNumber;
	private OrderStatus status;
	private PaymentMethod paymentMethod;
	private PaymentStatus paymentStatus;
	private String customerName;
	private String customerEmail;
	private String customerPhone;
	private List<OrderItemResponse> items;
	private String couponCode;
	private String deliveryName;
	private String deliveryPhone;
	private String addressLine1;
	private String addressLine2;
	private String landmark;
	private String city;
	private String state;
	private String pincode;
	private BigDecimal subtotal;
	private BigDecimal deliveryFee;
	private BigDecimal taxAmount;
	private BigDecimal discountAmount;
	private BigDecimal totalAmount;
	private BigDecimal deliveryDistanceKm;
	private Boolean freeDeliveryApplied;
	private String customerNote;
	private String cancellationReason;
	private List<OrderStatusHistoryResponse> statusHistory;
	private LocalDateTime acceptedAt;
	private LocalDateTime deliveredAt;
	private LocalDateTime cancelledAt;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
}
