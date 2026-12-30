
package com.fos.in.modules.order.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.order.enums.OrderStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OrderTrackingResponse {

	private String orderNumber;
	private OrderStatus currentStatus;
	private List<OrderStatusHistoryResponse> statusHistory;

	private LocalDateTime placedAt;
	private LocalDateTime acceptedAt;
	private LocalDateTime deliveredAt;
	private LocalDateTime cancelledAt;

	// Kitchen details
	private String kitchenName;
	private String kitchenPhone;

	// Delivery address
	private String deliveryAddress;

	// Delivery person details
	private String deliveryPersonName;
	private String deliveryPersonPhone;

	// Delivery assignment timeline
	private LocalDateTime assignedAt;
	private LocalDateTime pickedUpAt;
	private LocalDateTime deliveryCompletedAt;

	private String deliveryNote;

	private BigDecimal currentDriverLatitude;
	private BigDecimal currentDriverLongitude;
	private LocalDateTime locationUpdatedAt;

	private BigDecimal kitchenLatitude;
	private BigDecimal kitchenLongitude;
	private BigDecimal deliveryLatitude;
	private BigDecimal deliveryLongitude;

	// Whether customer should continue refreshing tracking
	private boolean active;
}
