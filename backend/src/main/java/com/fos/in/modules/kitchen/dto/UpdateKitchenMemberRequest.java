package com.fos.in.modules.kitchen.dto;

import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateKitchenMemberRequest {

	private KitchenMemberRole role;

	private KitchenMemberStatus status;
}