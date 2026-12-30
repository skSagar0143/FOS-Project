
package com.fos.in.modules.user.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;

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
public class UserResponse {

	private Long id;

	private String fullName;
	private String email;
	private String phone;

	private UserRole role;
	private UserStatus status;

	private Boolean deliveryAvailable;

	private Boolean emailVerified;
	private Boolean phoneVerified;

	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
}
