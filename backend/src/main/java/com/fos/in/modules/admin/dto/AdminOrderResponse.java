package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminOrderResponse {

	private Long id;
	private String orderNumber;

	private String customerName;
	private String customerPhone;
	private String customerEmail;

	private String kitchenName;

	private OrderStatus status;
	private PaymentMethod paymentMethod;
	private PaymentStatus paymentStatus;

	private BigDecimal subtotal;
	private BigDecimal deliveryFee;
	private BigDecimal taxAmount;
	private BigDecimal discountAmount;
	private BigDecimal totalAmount;

	private LocalDateTime createdAt;
}