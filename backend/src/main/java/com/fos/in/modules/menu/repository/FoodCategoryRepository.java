
package com.fos.in.modules.menu.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.menu.entity.FoodCategory;

public interface FoodCategoryRepository extends JpaRepository<FoodCategory, Long> {

	boolean existsByNameIgnoreCase(String name);

	boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

	List<FoodCategory> findAllByOrderByDisplayOrderAsc();

	List<FoodCategory> findAllByActiveTrueOrderByDisplayOrderAsc();
}
