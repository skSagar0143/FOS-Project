
package com.fos.in.modules.admin.dto;

import com.fos.in.modules.user.enums.UserStatus;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminUserStatusRequest {

	@NotNull(message = "User status is required")
	private UserStatus status;
}
