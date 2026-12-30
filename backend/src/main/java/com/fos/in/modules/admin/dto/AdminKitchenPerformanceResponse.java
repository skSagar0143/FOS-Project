package com.fos.in.modules.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminKitchenPerformanceResponse {

	private LocalDate startDate;
	private LocalDate endDate;

	private Long kitchenId;
	private String kitchenName;

	private Long totalOrders;
	private BigDecimal totalRevenue;
}