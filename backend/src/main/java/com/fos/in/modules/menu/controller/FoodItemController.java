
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

import com.fos.in.modules.menu.dto.FoodItemRequest;
import com.fos.in.modules.menu.dto.FoodItemResponse;
import com.fos.in.modules.menu.service.FoodItemService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/menu/items")
@RequiredArgsConstructor
public class FoodItemController {

	private final FoodItemService foodItemService;

	// Public APIs

	@GetMapping("/available")
	public ResponseEntity<List<FoodItemResponse>> getAvailableFoodItems() {
		return ResponseEntity.ok(foodItemService.getAvailableFoodItems());
	}

	@GetMapping("/category/{categoryId}")
	public ResponseEntity<List<FoodItemResponse>> getFoodItemsByCategory(@PathVariable Long categoryId) {

		return ResponseEntity.ok(foodItemService.getFoodItemsByCategory(categoryId));
	}

	// Kitchen owner APIs

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@PostMapping
	public ResponseEntity<FoodItemResponse> createFoodItem(@Valid @RequestBody FoodItemRequest request) {

		return ResponseEntity.status(HttpStatus.CREATED).body(foodItemService.createFoodItem(request));
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@PutMapping("/{id}")
	public ResponseEntity<FoodItemResponse> updateFoodItem(@PathVariable Long id,
			@Valid @RequestBody FoodItemRequest request) {

		return ResponseEntity.ok(foodItemService.updateFoodItem(id, request));
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@GetMapping
	public ResponseEntity<List<FoodItemResponse>> getAllFoodItems() {
		return ResponseEntity.ok(foodItemService.getAllFoodItems());
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@GetMapping("/{id}")
	public ResponseEntity<FoodItemResponse> getFoodItemById(@PathVariable Long id) {

		return ResponseEntity.ok(foodItemService.getFoodItemById(id));
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@GetMapping("/active")
	public ResponseEntity<List<FoodItemResponse>> getActiveFoodItems() {
		return ResponseEntity.ok(foodItemService.getActiveFoodItems());
	}

	@PreAuthorize("hasRole('KITCHEN_OWNER')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> deleteFoodItem(@PathVariable Long id) {

		foodItemService.deleteFoodItem(id);

		return ResponseEntity.noContent().build();
	}
}
