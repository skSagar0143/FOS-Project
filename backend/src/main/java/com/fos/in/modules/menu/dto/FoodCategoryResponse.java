
package com.fos.in.modules.menu.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class FoodCategoryResponse {

	private Long id;

	private String name;

	private String description;

	private Integer displayOrder;

	private Boolean active;

	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;
}
