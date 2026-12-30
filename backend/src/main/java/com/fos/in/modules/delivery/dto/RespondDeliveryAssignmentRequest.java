package com.fos.in.modules.delivery.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RespondDeliveryAssignmentRequest {

	@Size(max = 500, message = "Reason cannot exceed 500 characters")
	private String reason;
}
