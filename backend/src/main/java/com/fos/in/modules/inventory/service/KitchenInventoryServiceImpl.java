package com.fos.in.modules.inventory.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fos.in.modules.inventory.dto.InventoryItemRequest;
import com.fos.in.modules.inventory.dto.InventoryItemResponse;
import com.fos.in.modules.inventory.entity.KitchenInventoryItem;
import com.fos.in.modules.inventory.repository.KitchenInventoryRepository;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class KitchenInventoryServiceImpl implements KitchenInventoryService {

	private final KitchenInventoryRepository inventoryRepository;
	private final KitchenRepository kitchenRepository;
	private final KitchenMemberRepository kitchenMemberRepository;

	@Override
	@Transactional(readOnly = true)
	public List<InventoryItemResponse> getItems(Long kitchenId, Long userId) {
		validateAccess(kitchenId, userId);
		return inventoryRepository.findAllByKitchenIdAndActiveTrueOrderByNameAsc(kitchenId).stream()
				.map(this::toResponse).toList();
	}

	@Override
	public InventoryItemResponse createItem(Long kitchenId, Long userId, InventoryItemRequest request) {
		validateAccess(kitchenId, userId);
		String name = request.getName().trim();
		if (inventoryRepository.existsByKitchenIdAndNameIgnoreCaseAndActiveTrue(kitchenId, name)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An inventory item with this name already exists");
		}
		Kitchen kitchen = kitchenRepository.findById(kitchenId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kitchen not found"));
		KitchenInventoryItem item = new KitchenInventoryItem();
		item.setKitchen(kitchen);
		apply(item, request);
		return toResponse(inventoryRepository.save(item));
	}

	@Override
	public InventoryItemResponse updateItem(Long kitchenId, Long itemId, Long userId, InventoryItemRequest request) {
		validateAccess(kitchenId, userId);
		KitchenInventoryItem item = inventoryRepository.findByIdAndKitchenIdAndActiveTrue(itemId, kitchenId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
		String name = request.getName().trim();
		if (inventoryRepository.existsByKitchenIdAndNameIgnoreCaseAndIdNotAndActiveTrue(kitchenId, name, itemId)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An inventory item with this name already exists");
		}
		apply(item, request);
		return toResponse(inventoryRepository.save(item));
	}

	@Override
	public void deactivateItem(Long kitchenId, Long itemId, Long userId) {
		validateAccess(kitchenId, userId);
		KitchenInventoryItem item = inventoryRepository.findByIdAndKitchenIdAndActiveTrue(itemId, kitchenId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
		item.setActive(false);
		inventoryRepository.save(item);
	}

	private void validateAccess(Long kitchenId, Long userId) {
		boolean owner = kitchenRepository.existsByIdAndOwnerId(kitchenId, userId);
		boolean manager = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_MANAGER);
		boolean staff = kitchenMemberRepository.existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(
				kitchenId, userId, KitchenMemberStatus.ACTIVE, KitchenMemberRole.KITCHEN_STAFF);
		if (!owner && !manager && !staff) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this kitchen");
		}
	}

	private void apply(KitchenInventoryItem item, InventoryItemRequest request) {
		item.setName(request.getName().trim());
		item.setUnit(request.getUnit().trim());
		item.setCurrentStock(request.getCurrentStock());
		item.setLowStockThreshold(request.getLowStockThreshold());
		item.setNotes(request.getNotes());
	}

	private InventoryItemResponse toResponse(KitchenInventoryItem item) {
		boolean lowStock = item.getCurrentStock().compareTo(item.getLowStockThreshold()) <= 0;
		return new InventoryItemResponse(item.getId(), item.getKitchen().getId(), item.getName(), item.getUnit(),
				item.getCurrentStock(), item.getLowStockThreshold(), lowStock, item.getNotes(),
				item.getCreatedAt(), item.getUpdatedAt());
	}
}
