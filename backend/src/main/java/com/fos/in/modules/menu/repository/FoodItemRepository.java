
package com.fos.in.modules.menu.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.menu.entity.FoodItem;

public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {

	boolean existsByNameIgnoreCaseAndCategoryId(String name, Long categoryId);

	boolean existsByNameIgnoreCaseAndCategoryIdAndIdNot(String name, Long categoryId, Long id);

	List<FoodItem> findAllByOrderByDisplayOrderAsc();

	List<FoodItem> findAllByActiveTrueOrderByDisplayOrderAsc();

	List<FoodItem> findAllByCategoryIdAndActiveTrueOrderByDisplayOrderAsc(Long categoryId);

	List<FoodItem> findAllByCategoryIdAndActiveTrueAndAvailableTrueOrderByDisplayOrderAsc(Long categoryId);

	List<FoodItem> findAllByActiveTrueAndAvailableTrueOrderByDisplayOrderAsc();
}
