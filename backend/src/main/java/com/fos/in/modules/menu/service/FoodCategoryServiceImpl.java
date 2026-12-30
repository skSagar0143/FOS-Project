
package com.fos.in.modules.menu.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.menu.dto.FoodCategoryRequest;
import com.fos.in.modules.menu.dto.FoodCategoryResponse;
import com.fos.in.modules.menu.entity.FoodCategory;
import com.fos.in.modules.menu.mapper.FoodCategoryMapper;
import com.fos.in.modules.menu.repository.FoodCategoryRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class FoodCategoryServiceImpl implements FoodCategoryService {

	private final FoodCategoryRepository categoryRepository;
	private final FoodCategoryMapper categoryMapper;

	@Override
	public FoodCategoryResponse createCategory(FoodCategoryRequest request) {

		if (categoryRepository.existsByNameIgnoreCase(request.getName().trim())) {
			throw new IllegalArgumentException("Food category already exists");
		}

		FoodCategory category = new FoodCategory();

		category.setName(request.getName().trim());
		category.setDescription(request.getDescription());
		category.setDisplayOrder(request.getDisplayOrder());
		category.setActive(request.getActive());

		FoodCategory savedCategory = categoryRepository.save(category);

		log.info("Food category created successfully: {}", savedCategory.getName());

		return categoryMapper.toResponse(savedCategory);
	}

	@Override
	public FoodCategoryResponse updateCategory(Long id, FoodCategoryRequest request) {

		FoodCategory category = categoryRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Food category not found"));

		if (categoryRepository.existsByNameIgnoreCaseAndIdNot(request.getName().trim(), id)) {
			throw new IllegalArgumentException("Food category name already exists");
		}

		category.setName(request.getName().trim());
		category.setDescription(request.getDescription());
		category.setDisplayOrder(request.getDisplayOrder());
		category.setActive(request.getActive());

		FoodCategory updatedCategory = categoryRepository.save(category);

		log.info("Food category updated successfully: {}", updatedCategory.getName());

		return categoryMapper.toResponse(updatedCategory);
	}

	@Override
	@Transactional(readOnly = true)
	public FoodCategoryResponse getCategoryById(Long id) {

		FoodCategory category = categoryRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Food category not found"));

		return categoryMapper.toResponse(category);
	}

	@Override
	@Transactional(readOnly = true)
	public List<FoodCategoryResponse> getAllCategories() {

		return categoryRepository.findAllByOrderByDisplayOrderAsc().stream().map(categoryMapper::toResponse).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<FoodCategoryResponse> getActiveCategories() {

		return categoryRepository.findAllByActiveTrueOrderByDisplayOrderAsc().stream().map(categoryMapper::toResponse)
				.toList();
	}

	@Override
	public void deleteCategory(Long id) {

		FoodCategory category = categoryRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Food category not found"));

		// Soft delete: preserve category history and references.
		category.setActive(false);

		categoryRepository.save(category);

		log.info("Food category deactivated successfully: {}", category.getName());
	}
}
