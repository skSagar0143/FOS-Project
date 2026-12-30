package com.fos.in.modules.inventory.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record InventoryItemResponse(Long id, Long kitchenId, String name, String unit, BigDecimal currentStock,
		BigDecimal lowStockThreshold, boolean lowStock, String notes, LocalDateTime createdAt,
		LocalDateTime updatedAt) {
}
