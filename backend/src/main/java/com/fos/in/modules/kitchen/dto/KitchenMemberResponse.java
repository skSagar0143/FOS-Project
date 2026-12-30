package com.fos.in.modules.kitchen.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;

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
public class KitchenMemberResponse {

	private Long id;

	private Long kitchenId;

	private Long userId;

	private String fullName;

	private String email;

	private String phone;

	private KitchenMemberRole role;

	private KitchenMemberStatus status;

	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;
}