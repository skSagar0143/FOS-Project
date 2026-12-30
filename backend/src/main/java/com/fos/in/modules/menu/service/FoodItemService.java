
package com.fos.in.modules.menu.service;

import java.util.List;

import com.fos.in.modules.menu.dto.FoodItemRequest;
import com.fos.in.modules.menu.dto.FoodItemResponse;

public interface FoodItemService {

	FoodItemResponse createFoodItem(FoodItemRequest request);

	FoodItemResponse updateFoodItem(Long id, FoodItemRequest request);

	FoodItemResponse getFoodItemById(Long id);

	List<FoodItemResponse> getAllFoodItems();

	List<FoodItemResponse> getActiveFoodItems();

	List<FoodItemResponse> getAvailableFoodItems();

	List<FoodItemResponse> getFoodItemsByCategory(Long categoryId);

	void deleteFoodItem(Long id);
}
