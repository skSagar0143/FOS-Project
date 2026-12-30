package com.fos.in.modules.delivery.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CompleteDeliveryRequest {

	@Size(max = 500, message = "Delivery note cannot exceed 500 characters")
	private String deliveryNote;
}