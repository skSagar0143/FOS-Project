
package com.fos.in.modules.customer.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CustomerRegistrationRequest {

	@NotBlank(message = "Full name is required")
	@Size(max = 150, message = "Name cannot exceed 150 characters")
	private String fullName;

	@NotBlank(message = "Email is required")
	@Email(message = "Enter a valid email address")
	@Size(max = 150)
	private String email;

	@NotBlank(message = "Phone number is required")
	@Pattern(regexp = "^[6-9][0-9]{9}$", message = "Enter a valid 10-digit Indian mobile number")
	private String phone;

	@NotBlank(message = "Password is required")
	@Size(min = 8, max = 72, message = "Password must contain between 8 and 72 characters")
	private String password;
}
