
package com.fos.in.modules.cart.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CartResponse {

	private Long cartId;
	private List<CartItemResponse> items;
	private Integer totalItems;
	private BigDecimal subtotal;
}
