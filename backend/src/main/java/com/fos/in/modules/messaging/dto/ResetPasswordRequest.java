package com.fos.in.modules.messaging.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResetPasswordRequest {

	@NotBlank
	@Email
	private String email;

	@NotBlank
	@Pattern(regexp = "^[0-9]{6}$", message = "OTP must contain 6 digits")
	private String otp;

	@NotBlank
	@Size(min = 8, max = 72, message = "Password must be 8 to 72 characters")
	private String newPassword;

	@NotBlank
	private String confirmPassword;
}
