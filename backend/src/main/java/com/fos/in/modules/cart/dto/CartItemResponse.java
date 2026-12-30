
package com.fos.in.modules.cart.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CartItemResponse {

	private Long id;
	private Long foodItemId;
	private String foodItemName;
	private String imageUrl;
	private BigDecimal unitPrice;
	private Integer quantity;
	private BigDecimal totalPrice;
}
