package com.fos.in.modules.admin.dto;

import java.time.LocalDate;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminCustomerAnalyticsResponse {

	private LocalDate startDate;
	private LocalDate endDate;

	private long newCustomers;
	private long repeatCustomers;
	private long uniqueOrderingCustomers;
}