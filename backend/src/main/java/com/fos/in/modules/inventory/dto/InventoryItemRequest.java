package com.fos.in.modules.inventory.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class InventoryItemRequest {

	@NotBlank
	@Size(max = 150)
	private String name;

	@NotBlank
	@Size(max = 30)
	private String unit;

	@NotNull
	@DecimalMin("0.0")
	private BigDecimal currentStock;

	@NotNull
	@DecimalMin("0.0")
	private BigDecimal lowStockThreshold;

	@Size(max = 500)
	private String notes;
}
