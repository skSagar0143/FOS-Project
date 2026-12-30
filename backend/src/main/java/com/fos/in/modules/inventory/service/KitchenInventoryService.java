package com.fos.in.modules.inventory.service;

import java.util.List;

import com.fos.in.modules.inventory.dto.InventoryItemRequest;
import com.fos.in.modules.inventory.dto.InventoryItemResponse;

public interface KitchenInventoryService {

	List<InventoryItemResponse> getItems(Long kitchenId, Long userId);

	InventoryItemResponse createItem(Long kitchenId, Long userId, InventoryItemRequest request);

	InventoryItemResponse updateItem(Long kitchenId, Long itemId, Long userId, InventoryItemRequest request);

	void deactivateItem(Long kitchenId, Long itemId, Long userId);
}
