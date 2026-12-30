
package com.fos.in.modules.menu.service;

import java.util.List;

import com.fos.in.modules.menu.dto.FoodCategoryRequest;
import com.fos.in.modules.menu.dto.FoodCategoryResponse;

public interface FoodCategoryService {

	FoodCategoryResponse createCategory(FoodCategoryRequest request);

	FoodCategoryResponse updateCategory(Long id, FoodCategoryRequest request);

	FoodCategoryResponse getCategoryById(Long id);

	List<FoodCategoryResponse> getAllCategories();

	List<FoodCategoryResponse> getActiveCategories();

	void deleteCategory(Long id);
}
