package com.fos.in.modules.delivery.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AssignDeliveryRequest {

	@NotNull(message = "Delivery person ID is required")
	private Long deliveryPersonId;
}