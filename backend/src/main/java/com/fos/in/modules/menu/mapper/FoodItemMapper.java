
package com.fos.in.modules.menu.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.menu.dto.FoodItemResponse;
import com.fos.in.modules.menu.entity.FoodItem;

@Component
public class FoodItemMapper {

	public FoodItemResponse toResponse(FoodItem foodItem) {

		FoodItemResponse response = new FoodItemResponse();

		response.setId(foodItem.getId());
		response.setName(foodItem.getName());
		response.setDescription(foodItem.getDescription());

		response.setCategoryId(foodItem.getCategory().getId());
		response.setCategoryName(foodItem.getCategory().getName());

		response.setPrice(foodItem.getPrice());
		response.setImageUrl(foodItem.getImageUrl());
		response.setVegetarian(foodItem.getVegetarian());
		response.setPreparationTimeMinutes(foodItem.getPreparationTimeMinutes());
		response.setDisplayOrder(foodItem.getDisplayOrder());
		response.setAvailable(foodItem.getAvailable());
		response.setActive(foodItem.getActive());

		response.setCreatedAt(foodItem.getCreatedAt());
		response.setUpdatedAt(foodItem.getUpdatedAt());

		return response;
	}
}
