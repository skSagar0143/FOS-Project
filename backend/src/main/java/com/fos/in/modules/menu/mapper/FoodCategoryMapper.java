
package com.fos.in.modules.menu.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.menu.dto.FoodCategoryResponse;
import com.fos.in.modules.menu.entity.FoodCategory;

@Component
public class FoodCategoryMapper {

	public FoodCategoryResponse toResponse(FoodCategory category) {

		FoodCategoryResponse response = new FoodCategoryResponse();

		response.setId(category.getId());
		response.setName(category.getName());
		response.setDescription(category.getDescription());
		response.setDisplayOrder(category.getDisplayOrder());
		response.setActive(category.getActive());
		response.setCreatedAt(category.getCreatedAt());
		response.setUpdatedAt(category.getUpdatedAt());

		return response;
	}
}
