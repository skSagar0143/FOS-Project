
package com.fos.in.modules.customer.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.user.enums.UserStatus;

import lombok.Data;

@Data
public class CustomerResponse {

	private Long id;

	private String fullName;

	private String email;

	private String phone;

	private UserStatus status;

	private Boolean emailVerified;

	private Boolean phoneVerified;

	private LocalDateTime createdAt;
}
