package com.fos.in.modules.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UserProfileUpdateRequest {

	@Size(min = 2, max = 150, message = "Full name must contain 2 to 150 characters")
	private String fullName;

	@Email(message = "Enter a valid email address")
	@Size(max = 150, message = "Email cannot exceed 150 characters")
	private String email;

	@Pattern(regexp = "^(?:[6-9][0-9]{9})?$", message = "Enter a valid 10-digit Indian mobile number")
	private String phone;
}
