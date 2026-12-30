
package com.fos.in.modules.menu.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.menu.dto.FoodCategoryRequest;
import com.fos.in.modules.menu.dto.FoodCategoryResponse;
import com.fos.in.modules.menu.service.FoodCategoryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/menu/categories")
@RequiredArgsConstructor
public class FoodCategoryController {

	private final FoodCategoryService categoryService;

	// Public API: customers can view active categories.
	@GetMapping("/active")
	public ResponseEntity<List<FoodCategoryResponse>> getActiveCategories() {
		return ResponseEntity.ok(categoryService.getActiveCategories());
	}

	// Owner-only APIs.
	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@PostMapping
	public ResponseEntity<FoodCategoryResponse> createCategory(@Valid @RequestBody FoodCategoryRequest request) {

		return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.createCategory(request));
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@PutMapping("/{id}")
	public ResponseEntity<FoodCategoryResponse> updateCategory(@PathVariable Long id,
			@Valid @RequestBody FoodCategoryRequest request) {

		return ResponseEntity.ok(categoryService.updateCategory(id, request));
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@GetMapping("/{id}")
	public ResponseEntity<FoodCategoryResponse> getCategoryById(@PathVariable Long id) {

		return ResponseEntity.ok(categoryService.getCategoryById(id));
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@GetMapping
	public ResponseEntity<List<FoodCategoryResponse>> getAllCategories() {
		return ResponseEntity.ok(categoryService.getAllCategories());
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {

		categoryService.deleteCategory(id);

		return ResponseEntity.noContent().build();
	}
}
