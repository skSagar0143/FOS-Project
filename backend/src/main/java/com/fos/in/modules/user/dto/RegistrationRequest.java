package com.fos.in.modules.user.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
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
public class RegistrationRequest {

	@NotBlank(message = "Full name is required")
	@Size(max = 150, message = "Full name cannot exceed 150 characters")
	private String fullName;

	@Email(message = "Enter a valid email address")
	@Size(max = 150, message = "Email cannot exceed 150 characters")
	private String email;

	@Pattern(regexp = "^(?:[6-9][0-9]{9})?$", message = "Enter a valid 10-digit Indian mobile number")
	private String phone;

	@NotBlank(message = "Password is required")
	@Size(min = 8, max = 72, message = "Password must contain 8 to 72 characters")
	private String password;

	@AssertTrue(message = "At least one of email or phone number is required")
	public boolean isEmailOrPhoneProvided() {
		return (email != null && !email.isBlank()) || (phone != null && !phone.isBlank());
	}
}
