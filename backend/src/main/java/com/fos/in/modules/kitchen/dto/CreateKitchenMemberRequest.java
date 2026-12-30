package com.fos.in.modules.kitchen.dto;

import com.fos.in.modules.kitchen.enums.KitchenMemberRole;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateKitchenMemberRequest {

	@NotBlank(message = "Full name is required")
	@Size(max = 150, message = "Full name cannot exceed 150 characters")
	private String fullName;

	@Email(message = "Enter a valid email address")
	@Size(max = 150, message = "Email cannot exceed 150 characters")
	private String email;

	@Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
	private String phone;

	@NotBlank(message = "Password is required")
	@Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
	private String password;

	private KitchenMemberRole role;
}