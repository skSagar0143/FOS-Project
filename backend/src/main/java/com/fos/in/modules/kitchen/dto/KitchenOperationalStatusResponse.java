
package com.fos.in.modules.kitchen.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class KitchenOperationalStatusResponse {

	private Long kitchenId;

	private boolean adminEnabled;

	private boolean manuallyOpen;

	private boolean withinOperatingHours;

	private boolean temporarilyClosed;

	private boolean acceptingOrders;

	private String statusMessage;

	private LocalDateTime nextOpeningTime;
}
