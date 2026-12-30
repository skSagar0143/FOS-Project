
package com.fos.in.modules.menu.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class FoodCategoryRequest {

	@NotBlank(message = "Category name is required")
	@Size(max = 100, message = "Category name cannot exceed 100 characters")
	private String name;

	@Size(max = 500, message = "Description cannot exceed 500 characters")
	private String description;

	@NotNull(message = "Display order is required")
	@PositiveOrZero(message = "Display order cannot be negative")
	private Integer displayOrder = 0;

	@NotNull(message = "Active status is required")
	private Boolean active = true;
}
