
package com.fos.in.modules.cart.mapper;

import java.math.BigDecimal;

import org.springframework.stereotype.Component;

import com.fos.in.modules.cart.dto.CartItemResponse;
import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.cart.entity.Cart;
import com.fos.in.modules.cart.entity.CartItem;

@Component
public class CartMapper {

	public CartItemResponse toItemResponse(CartItem item) {

		BigDecimal totalPrice = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));

		return CartItemResponse.builder().id(item.getId()).foodItemId(item.getFoodItem().getId())
				.foodItemName(item.getFoodItem().getName()).imageUrl(item.getFoodItem().getImageUrl())
				.unitPrice(item.getUnitPrice()).quantity(item.getQuantity()).totalPrice(totalPrice).build();
	}

	public CartResponse toResponse(Cart cart) {

		var itemResponses = cart.getItems().stream().map(this::toItemResponse).toList();

		int totalItems = cart.getItems().stream().mapToInt(CartItem::getQuantity).sum();

		BigDecimal subtotal = cart.getItems().stream()
				.map(item -> item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
				.reduce(BigDecimal.ZERO, BigDecimal::add);

		return CartResponse.builder().cartId(cart.getId()).items(itemResponses).totalItems(totalItems)
				.subtotal(subtotal).build();
	}
}
