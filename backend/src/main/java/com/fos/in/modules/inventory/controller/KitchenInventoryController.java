package com.fos.in.modules.inventory.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.inventory.dto.InventoryItemRequest;
import com.fos.in.modules.inventory.dto.InventoryItemResponse;
import com.fos.in.modules.inventory.service.KitchenInventoryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/{kitchenId}/inventory")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'KITCHEN_MANAGER', 'KITCHEN_STAFF')")
public class KitchenInventoryController {

	private final KitchenInventoryService inventoryService;

	@GetMapping
	public List<InventoryItemResponse> getItems(@PathVariable Long kitchenId, @AuthenticationPrincipal Jwt jwt) {
		return inventoryService.getItems(kitchenId, userId(jwt));
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public InventoryItemResponse createItem(@PathVariable Long kitchenId, @Valid @RequestBody InventoryItemRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		return inventoryService.createItem(kitchenId, userId(jwt), request);
	}

	@PutMapping("/{itemId}")
	public InventoryItemResponse updateItem(@PathVariable Long kitchenId, @PathVariable Long itemId,
			@Valid @RequestBody InventoryItemRequest request, @AuthenticationPrincipal Jwt jwt) {
		return inventoryService.updateItem(kitchenId, itemId, userId(jwt), request);
	}

	@DeleteMapping("/{itemId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deactivateItem(@PathVariable Long kitchenId, @PathVariable Long itemId,
			@AuthenticationPrincipal Jwt jwt) {
		inventoryService.deactivateItem(kitchenId, itemId, userId(jwt));
	}

	private Long userId(Jwt jwt) {
		return Long.valueOf(jwt.getClaim("userId").toString());
	}
}
