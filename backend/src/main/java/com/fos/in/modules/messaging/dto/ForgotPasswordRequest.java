package com.fos.in.modules.messaging.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ForgotPasswordRequest {

	@NotBlank(message = "Email or mobile number is required")
	@Size(max = 150, message = "Identifier cannot exceed 150 characters")
	private String identifier;
}
