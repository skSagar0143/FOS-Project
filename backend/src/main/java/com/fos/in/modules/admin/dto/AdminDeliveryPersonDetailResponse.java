package com.fos.in.modules.admin.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.user.enums.UserStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminDeliveryPersonDetailResponse {

	private Long id;
	private String fullName;
	private String email;
	private String phone;

	private UserStatus status;

	private Boolean emailVerified;
	private Boolean phoneVerified;

	private LocalDateTime lastLoginAt;
	private LocalDateTime createdAt;

	private long totalAssignments;
	private long completedDeliveries;
	private long pendingAssignments;

	private List<DeliveryActivityInfo> recentActivities;

	@Getter
	@Builder
	public static class DeliveryActivityInfo {

		private Long assignmentId;
		private Long orderId;
		private String orderNumber;
		private String orderStatus;

		private LocalDateTime assignedAt;
		private LocalDateTime pickedUpAt;
		private LocalDateTime deliveredAt;
	}
}