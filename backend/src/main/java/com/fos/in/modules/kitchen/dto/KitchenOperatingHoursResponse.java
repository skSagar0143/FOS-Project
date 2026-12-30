
package com.fos.in.modules.kitchen.dto;

import java.time.DayOfWeek;
import java.time.LocalTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class KitchenOperatingHoursResponse {

	private Long id;
	private DayOfWeek dayOfWeek;
	private LocalTime opensAt;
	private LocalTime closesAt;
	private boolean closed;
}
