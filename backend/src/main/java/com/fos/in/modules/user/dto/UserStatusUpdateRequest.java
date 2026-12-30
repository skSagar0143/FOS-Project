package com.fos.in.modules.user.dto;

import com.fos.in.modules.user.enums.UserStatus;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UserStatusUpdateRequest {

	@NotNull(message = "User status is required")
	private UserStatus status;
}
