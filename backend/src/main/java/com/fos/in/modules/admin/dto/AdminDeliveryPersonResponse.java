package com.fos.in.modules.admin.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.user.enums.UserStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminDeliveryPersonResponse {

	private Long id;
	private String fullName;
	private String email;
	private String phone;

	private UserStatus status;

	private Boolean emailVerified;
	private Boolean phoneVerified;

	private LocalDateTime lastLoginAt;
	private LocalDateTime createdAt;
}