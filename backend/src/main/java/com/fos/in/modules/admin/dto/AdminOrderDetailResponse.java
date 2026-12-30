package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.enums.RefundStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminOrderDetailResponse {

	private Long id;
	private String orderNumber;

	private OrderStatus status;
	private PaymentMethod paymentMethod;
	private PaymentStatus paymentStatus;

	private BigDecimal subtotal;
	private BigDecimal deliveryFee;
	private BigDecimal taxAmount;
	private BigDecimal discountAmount;
	private BigDecimal totalAmount;
	private BigDecimal deliveryDistanceKm;
	private Boolean freeDeliveryApplied;

	private String customerNote;
	private String cancellationReason;

	private String deliveryName;
	private String deliveryPhone;
	private String addressLine1;
	private String addressLine2;
	private String landmark;
	private String city;
	private String state;
	private String pincode;

	private LocalDateTime acceptedAt;
	private LocalDateTime deliveredAt;
	private LocalDateTime cancelledAt;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;

	private CustomerInfo customer;
	private KitchenInfo kitchen;
	private DeliveryInfo delivery;

	private List<OrderItemInfo> items;
	private List<PaymentInfo> payments;
	private List<OrderHistoryInfo> statusHistory;

	@Getter
	@Builder
	public static class CustomerInfo {
		private Long id;
		private String fullName;
		private String email;
		private String phone;
	}

	@Getter
	@Builder
	public static class KitchenInfo {
		private Long id;
		private String kitchenName;
		private String ownerName;
		private String email;
		private String phone;
	}

	@Getter
	@Builder
	public static class DeliveryInfo {
		private Long assignmentId;
		private Long deliveryPersonId;
		private String deliveryPersonName;
		private String deliveryPersonPhone;
		private LocalDateTime assignedAt;
		private LocalDateTime pickedUpAt;
		private LocalDateTime deliveredAt;
		private String deliveryNote;
	}

	@Getter
	@Builder
	public static class OrderItemInfo {
		private Long id;
		private String foodName;
		private Integer quantity;
		private BigDecimal unitPrice;
		private BigDecimal totalPrice;
	}

	@Getter
	@Builder
	public static class PaymentInfo {
		private Long id;
		private PaymentMethod paymentMethod;
		private PaymentStatus paymentStatus;
		private BigDecimal amount;
		private String currency;
		private String paymentProvider;
		private String providerOrderId;
		private String providerPaymentId;
		private String failureReason;
		private LocalDateTime paidAt;
		private LocalDateTime failedAt;
		private LocalDateTime createdAt;
		private List<RefundInfo> refunds;
	}

	@Getter
	@Builder
	public static class RefundInfo {
		private Long id;
		private String providerRefundId;
		private BigDecimal amount;
		private String currency;
		private RefundStatus refundStatus;
		private String reason;
		private String failureReason;
		private LocalDateTime processedAt;
		private LocalDateTime createdAt;
	}

	@Getter
	@Builder
	public static class OrderHistoryInfo {
		private Long id;
		private OrderStatus status;
		private String description;
		private LocalDateTime createdAt;
	}
}