
package com.fos.in.modules.menu.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class FoodItemRequest {

	@NotBlank(message = "Food item name is required")
	@Size(max = 150, message = "Name cannot exceed 150 characters")
	private String name;

	@Size(max = 1000, message = "Description cannot exceed 1000 characters")
	private String description;

	@NotNull(message = "Category ID is required")
	@Positive(message = "Category ID must be positive")
	private Long categoryId;

	@NotNull(message = "Price is required")
	@DecimalMin(value = "0.01", message = "Price must be greater than zero")
	private BigDecimal price;

	@Size(max = 500, message = "Image URL cannot exceed 500 characters")
	private String imageUrl;

	@NotNull(message = "Vegetarian status is required")
	private Boolean vegetarian = false;

	@Positive(message = "Preparation time must be positive")
	private Integer preparationTimeMinutes;

	@NotNull(message = "Display order is required")
	@PositiveOrZero(message = "Display order cannot be negative")
	private Integer displayOrder = 0;

	@NotNull(message = "Availability status is required")
	private Boolean available = true;

	@NotNull(message = "Active status is required")
	private Boolean active = true;
}
