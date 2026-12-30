package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.user.enums.UserStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminCustomerDetailResponse {

	private Long id;
	private String fullName;
	private String email;
	private String phone;

	private UserStatus status;

	private Boolean emailVerified;
	private Boolean phoneVerified;

	private LocalDateTime lastLoginAt;
	private LocalDateTime createdAt;

	private long totalOrders;
	private long deliveredOrders;
	private long cancelledOrders;

	private BigDecimal paidOrderValue;

	private List<CustomerOrderInfo> recentOrders;

	@Getter
	@Builder
	public static class CustomerOrderInfo {

		private Long id;
		private String orderNumber;
		private OrderStatus status;
		private PaymentStatus paymentStatus;
		private BigDecimal totalAmount;
		private LocalDateTime createdAt;
	}
}