package com.fos.in.modules.inventory.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.inventory.entity.KitchenInventoryItem;

public interface KitchenInventoryRepository extends JpaRepository<KitchenInventoryItem, Long> {

	List<KitchenInventoryItem> findAllByKitchenIdAndActiveTrueOrderByNameAsc(Long kitchenId);

	Optional<KitchenInventoryItem> findByIdAndKitchenIdAndActiveTrue(Long id, Long kitchenId);

	boolean existsByKitchenIdAndNameIgnoreCaseAndActiveTrue(Long kitchenId, String name);

	boolean existsByKitchenIdAndNameIgnoreCaseAndIdNotAndActiveTrue(Long kitchenId, String name, Long id);
}
