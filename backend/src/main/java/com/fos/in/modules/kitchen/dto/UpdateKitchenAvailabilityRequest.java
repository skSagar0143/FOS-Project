package com.fos.in.modules.kitchen.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateKitchenAvailabilityRequest {

	@NotNull
	private Boolean isOpen;
}
