package com.fos.in.modules.delivery.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryAssignmentResponse {

	private Long id;

	private Long orderId;

	private String orderNumber;

	private Long deliveryPersonId;

	private String deliveryPersonName;

	private String customerName;

	private String customerPhone;

	private String deliveryAddress;

	private String orderStatus;

	private String paymentMethod;

	private String paymentStatus;

	private BigDecimal totalAmount;

	private String assignmentStatus;

	private String rejectionReason;

	private LocalDateTime assignedAt;

	private LocalDateTime acceptedAt;

	private LocalDateTime rejectedAt;

	private LocalDateTime pickedUpAt;

	private LocalDateTime deliveredAt;

	private String deliveryNote;
}