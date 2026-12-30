
package com.fos.in.modules.menu.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.fileupload.service.FileStorageUrlValidator;
import com.fos.in.modules.menu.dto.FoodItemRequest;
import com.fos.in.modules.menu.dto.FoodItemResponse;
import com.fos.in.modules.menu.entity.FoodCategory;
import com.fos.in.modules.menu.entity.FoodItem;
import com.fos.in.modules.menu.mapper.FoodItemMapper;
import com.fos.in.modules.menu.repository.FoodCategoryRepository;
import com.fos.in.modules.menu.repository.FoodItemRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class FoodItemServiceImpl implements FoodItemService {

	private final FoodItemRepository foodItemRepository;
	private final FoodCategoryRepository categoryRepository;
	private final FoodItemMapper foodItemMapper;
	private final FileStorageUrlValidator fileStorageUrlValidator;

	@Override
	public FoodItemResponse createFoodItem(FoodItemRequest request) {

		validateImageUrl(request.getImageUrl());

		FoodCategory category = getActiveCategory(request.getCategoryId());

		String name = request.getName().trim();

		if (foodItemRepository.existsByNameIgnoreCaseAndCategoryId(name, category.getId())) {
			throw new IllegalArgumentException("Food item already exists in this category");
		}

		FoodItem foodItem = new FoodItem();

		mapRequestToEntity(request, foodItem, category);

		FoodItem savedItem = foodItemRepository.save(foodItem);

		log.info("Food item created successfully: {}", savedItem.getName());

		return foodItemMapper.toResponse(savedItem);
	}

	@Override
	public FoodItemResponse updateFoodItem(Long id, FoodItemRequest request) {

		FoodItem foodItem = foodItemRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Food item not found"));

		validateImageUrl(request.getImageUrl());

		FoodCategory category = getActiveCategory(request.getCategoryId());

		String name = request.getName().trim();

		if (foodItemRepository.existsByNameIgnoreCaseAndCategoryIdAndIdNot(name, category.getId(), id)) {

			throw new IllegalArgumentException("Food item name already exists in this category");
		}

		mapRequestToEntity(request, foodItem, category);

		FoodItem updatedItem = foodItemRepository.save(foodItem);

		log.info("Food item updated successfully: {}", updatedItem.getName());

		return foodItemMapper.toResponse(updatedItem);
	}

	@Override
	@Transactional(readOnly = true)
	public FoodItemResponse getFoodItemById(Long id) {

		FoodItem foodItem = foodItemRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Food item not found"));

		return foodItemMapper.toResponse(foodItem);
	}

	@Override
	@Transactional(readOnly = true)
	public List<FoodItemResponse> getAllFoodItems() {

		return foodItemRepository.findAllByOrderByDisplayOrderAsc().stream().map(foodItemMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<FoodItemResponse> getActiveFoodItems() {

		return foodItemRepository.findAllByActiveTrueOrderByDisplayOrderAsc().stream().map(foodItemMapper::toResponse)
				.toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<FoodItemResponse> getAvailableFoodItems() {

		return foodItemRepository.findAllByActiveTrueAndAvailableTrueOrderByDisplayOrderAsc().stream()
				.map(foodItemMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<FoodItemResponse> getFoodItemsByCategory(Long categoryId) {

		return foodItemRepository.findAllByCategoryIdAndActiveTrueAndAvailableTrueOrderByDisplayOrderAsc(categoryId)
				.stream().map(foodItemMapper::toResponse).toList();
	}

	@Override
	public void deleteFoodItem(Long id) {

		FoodItem foodItem = foodItemRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Food item not found"));

		foodItem.setActive(false);
		foodItem.setAvailable(false);

		foodItemRepository.save(foodItem);

		log.info("Food item deactivated successfully: {}", foodItem.getName());
	}

	private FoodCategory getActiveCategory(Long categoryId) {

		FoodCategory category = categoryRepository.findById(categoryId)
				.orElseThrow(() -> new IllegalArgumentException("Food category not found"));

		if (!Boolean.TRUE.equals(category.getActive())) {
			throw new IllegalArgumentException("Cannot assign food item to an inactive category");
		}

		return category;
	}

	private void mapRequestToEntity(FoodItemRequest request, FoodItem foodItem, FoodCategory category) {

		foodItem.setName(request.getName().trim());
		foodItem.setDescription(request.getDescription());
		foodItem.setCategory(category);
		foodItem.setPrice(request.getPrice());

		if (request.getImageUrl() != null) {
			foodItem.setImageUrl(request.getImageUrl());
		}

		foodItem.setVegetarian(request.getVegetarian());
		foodItem.setPreparationTimeMinutes(request.getPreparationTimeMinutes());
		foodItem.setDisplayOrder(request.getDisplayOrder());
		foodItem.setAvailable(request.getAvailable());
		foodItem.setActive(request.getActive());
	}

	private void validateImageUrl(String imageUrl) {

		if (imageUrl == null || imageUrl.isBlank()) {
			return;
		}

		if (!fileStorageUrlValidator.isValidFoodItemImageUrl(imageUrl)) {
			throw new IllegalArgumentException("Invalid food item image URL");
		}
	}
}
