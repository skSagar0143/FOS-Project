
package com.fos.in.modules.cart.service;

import java.util.List;

import com.fos.in.modules.cart.dto.AddToCartRequest;
import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.cart.dto.UpdateCartItemRequest;

public interface CartService {

	CartResponse addToCart(Long customerId, AddToCartRequest request);

	CartResponse getCart(Long customerId);

	CartResponse updateCartItem(Long customerId, Long cartItemId, UpdateCartItemRequest request);

	CartResponse removeCartItem(Long customerId, Long cartItemId);

	void clearCart(Long customerId);

	CartResponse addItemsToCart(Long customerId, List<AddToCartRequest> requests);
}
