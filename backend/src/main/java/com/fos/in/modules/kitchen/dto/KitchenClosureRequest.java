
package com.fos.in.modules.kitchen.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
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
public class KitchenClosureRequest {

	@NotNull
	private LocalDateTime startsAt;

	@NotNull
	private LocalDateTime endsAt;

	@Size(max = 500)
	private String reason;

	public boolean isValidTimeRange() {
		return startsAt != null && endsAt != null && endsAt.isAfter(startsAt);
	}
}
