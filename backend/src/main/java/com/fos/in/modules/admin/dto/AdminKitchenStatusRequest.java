package com.fos.in.modules.admin.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminKitchenStatusRequest {

	@NotNull(message = "Admin enabled status is required")
	private Boolean adminEnabled;
}