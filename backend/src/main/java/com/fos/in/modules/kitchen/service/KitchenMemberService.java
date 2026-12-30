package com.fos.in.modules.kitchen.service;

import java.util.List;

import com.fos.in.modules.kitchen.dto.CreateKitchenMemberRequest;
import com.fos.in.modules.kitchen.dto.KitchenMemberResponse;
import com.fos.in.modules.kitchen.dto.UpdateKitchenMemberRequest;

public interface KitchenMemberService {

	List<KitchenMemberResponse> getKitchenMembers(Long kitchenId, Long ownerId);

	KitchenMemberResponse createKitchenMember(Long kitchenId, Long ownerId, CreateKitchenMemberRequest request);

	KitchenMemberResponse updateKitchenMember(Long kitchenId, Long memberId, Long ownerId,
			UpdateKitchenMemberRequest request);
}