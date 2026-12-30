
package com.fos.in.modules.kitchen.dto;

import java.time.DayOfWeek;
import java.time.LocalTime;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KitchenOperatingHoursRequest {

	@NotNull
	private DayOfWeek dayOfWeek;

	private LocalTime opensAt;

	private LocalTime closesAt;

	private boolean closed;

	public boolean isValidOperatingTime() {
		if (closed) {
			return true;
		}

		return opensAt != null && closesAt != null && !opensAt.equals(closesAt);
	}
}
