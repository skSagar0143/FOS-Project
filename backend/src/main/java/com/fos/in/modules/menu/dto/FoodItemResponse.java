
package com.fos.in.modules.menu.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class FoodItemResponse {

	private Long id;

	private String name;

	private String description;

	private Long categoryId;

	private String categoryName;

	private BigDecimal price;

	private String imageUrl;

	private Boolean vegetarian;

	private Integer preparationTimeMinutes;

	private Integer displayOrder;

	private Boolean available;

	private Boolean active;

	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;
}
