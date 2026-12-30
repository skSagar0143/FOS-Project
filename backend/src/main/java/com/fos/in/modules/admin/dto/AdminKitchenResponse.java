package com.fos.in.modules.admin.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminKitchenResponse {

	private Long id;
	private String kitchenName;
	private String ownerName;
	private String email;
	private String phone;
	private String city;
	private String state;
	private String fssaiLicenseNumber;
	private Boolean isOpen;
	private Boolean adminEnabled;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
}