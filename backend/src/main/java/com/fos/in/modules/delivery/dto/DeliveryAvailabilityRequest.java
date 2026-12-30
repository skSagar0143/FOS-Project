package com.fos.in.modules.delivery.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryAvailabilityRequest {

	@NotNull(message = "Availability is required")
	private Boolean available;
}
