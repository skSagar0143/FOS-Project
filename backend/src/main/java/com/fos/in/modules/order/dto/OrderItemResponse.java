
package com.fos.in.modules.order.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OrderItemResponse {

	private Long id;
	private Long foodItemId;
	private String foodName;
	private Integer quantity;
	private BigDecimal unitPrice;
	private BigDecimal totalPrice;
}
