package com.fos.in.modules.kitchen.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.kitchen.dto.CreateKitchenMemberRequest;
import com.fos.in.modules.kitchen.dto.KitchenMemberResponse;
import com.fos.in.modules.kitchen.dto.UpdateKitchenMemberRequest;
import com.fos.in.modules.kitchen.service.KitchenMemberService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/{kitchenId}/members")
@RequiredArgsConstructor
@PreAuthorize("hasRole('KITCHEN_OWNER')")
public class KitchenMemberController {

	private final KitchenMemberService kitchenMemberService;

	@GetMapping
	public ResponseEntity<List<KitchenMemberResponse>> getKitchenMembers(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {
		Long ownerId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(kitchenMemberService.getKitchenMembers(kitchenId, ownerId));
	}

	@PostMapping
	public ResponseEntity<KitchenMemberResponse> createKitchenMember(@PathVariable Long kitchenId,
			@Valid @RequestBody CreateKitchenMemberRequest request, @AuthenticationPrincipal Jwt jwt) {
		Long ownerId = Long.valueOf(jwt.getClaim("userId").toString());

		KitchenMemberResponse response = kitchenMemberService.createKitchenMember(kitchenId, ownerId, request);

		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PatchMapping("/{memberId}")
	public ResponseEntity<KitchenMemberResponse> updateKitchenMember(@PathVariable Long kitchenId,
			@PathVariable Long memberId, @RequestBody UpdateKitchenMemberRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		Long ownerId = Long.valueOf(jwt.getClaim("userId").toString());

		return ResponseEntity.ok(kitchenMemberService.updateKitchenMember(kitchenId, memberId, ownerId, request));
	}
}