
package com.fos.in.modules.cart.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.cart.dto.AddToCartRequest;
import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.cart.dto.UpdateCartItemRequest;
import com.fos.in.modules.cart.entity.Cart;
import com.fos.in.modules.cart.entity.CartItem;
import com.fos.in.modules.cart.mapper.CartMapper;
import com.fos.in.modules.cart.repository.CartItemRepository;
import com.fos.in.modules.cart.repository.CartRepository;
import com.fos.in.modules.menu.entity.FoodItem;
import com.fos.in.modules.menu.repository.FoodItemRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CartServiceImpl implements CartService {

	private final CartRepository cartRepository;
	private final CartItemRepository cartItemRepository;
	private final FoodItemRepository foodItemRepository;
	private final UserRepository userRepository;
	private final CartMapper cartMapper;

	@Override
	public CartResponse addToCart(Long customerId, AddToCartRequest request) {

		User customer = getCustomer(customerId);

		FoodItem foodItem = foodItemRepository.findById(request.getFoodItemId())
				.filter(item -> Boolean.TRUE.equals(item.getActive()))
				.filter(item -> Boolean.TRUE.equals(item.getAvailable()))
				.orElseThrow(() -> new IllegalArgumentException("Food item not found or unavailable"));

		Cart cart = cartRepository.findByCustomerId(customerId).orElseGet(() -> {
			Cart newCart = new Cart();
			newCart.setCustomer(customer);
			return cartRepository.save(newCart);
		});

		CartItem cartItem = cartItemRepository.findByCartIdAndFoodItemId(cart.getId(), foodItem.getId())
				.orElseGet(() -> {
					CartItem newItem = new CartItem();
					newItem.setCart(cart);
					newItem.setFoodItem(foodItem);
					newItem.setQuantity(0);
					newItem.setUnitPrice(foodItem.getPrice());
					return newItem;
				});

		cartItem.setQuantity(cartItem.getQuantity() + request.getQuantity());

		// Always use the current menu price when adding an item.
		cartItem.setUnitPrice(foodItem.getPrice());

		cartItemRepository.save(cartItem);

		return getCartResponse(cart.getId());
	}

	@Override
	@Transactional(readOnly = true)
	public CartResponse getCart(Long customerId) {

		Cart cart = cartRepository.findByCustomerId(customerId)
				.orElseThrow(() -> new IllegalArgumentException("Cart not found"));

		return cartMapper.toResponse(cart);
	}

	@Override
	public CartResponse updateCartItem(Long customerId, Long cartItemId, UpdateCartItemRequest request) {

		Cart cart = getCustomerCart(customerId);

		CartItem cartItem = getCartItem(cart.getId(), cartItemId);

		cartItem.setQuantity(request.getQuantity());

		cartItemRepository.save(cartItem);

		return getCartResponse(cart.getId());
	}

	@Override
	public CartResponse removeCartItem(Long customerId, Long cartItemId) {

		Cart cart = getCustomerCart(customerId);

		CartItem cartItem = getCartItem(cart.getId(), cartItemId);

		cartItemRepository.delete(cartItem);

		return getCartResponse(cart.getId());
	}

	@Override
	public void clearCart(Long customerId) {

		Cart cart = getCustomerCart(customerId);

		cartItemRepository.deleteAllByCartId(cart.getId());

		log.info("Cart cleared for customer {}", customerId);
	}

	private User getCustomer(Long customerId) {

		return userRepository.findById(customerId).filter(user -> user.getRole().name().equals("CUSTOMER"))
				.orElseThrow(() -> new IllegalArgumentException("Customer not found"));
	}

	private Cart getCustomerCart(Long customerId) {

		return cartRepository.findByCustomerId(customerId)
				.orElseThrow(() -> new IllegalArgumentException("Cart not found"));
	}

	private CartItem getCartItem(Long cartId, Long cartItemId) {

		return cartItemRepository.findByIdAndCartId(cartItemId, cartId)
				.orElseThrow(() -> new IllegalArgumentException("Cart item not found"));
	}

	private CartResponse getCartResponse(Long cartId) {

		Cart cart = cartRepository.findById(cartId).orElseThrow(() -> new IllegalArgumentException("Cart not found"));

		return cartMapper.toResponse(cart);
	}

	@Override
	public CartResponse addItemsToCart(Long customerId, List<AddToCartRequest> requests) {

		User customer = getCustomer(customerId);

		if (requests == null || requests.isEmpty()) {
			throw new IllegalArgumentException("No food items provided");
		}

		// Validate every item before modifying the cart.
		List<FoodItem> foodItems = requests.stream().map(request -> {

			if (request.getQuantity() == null || request.getQuantity() < 1) {
				throw new IllegalArgumentException("Quantity must be at least 1");
			}

			return foodItemRepository.findById(request.getFoodItemId())
					.filter(item -> Boolean.TRUE.equals(item.getActive()))
					.filter(item -> Boolean.TRUE.equals(item.getAvailable()))
					.orElseThrow(() -> new IllegalArgumentException(
							"Food item not found or unavailable: " + request.getFoodItemId()));

		}).toList();

		Cart cart = cartRepository.findByCustomerId(customerId).orElseGet(() -> {
			Cart newCart = new Cart();
			newCart.setCustomer(customer);
			return cartRepository.save(newCart);
		});

		for (int i = 0; i < requests.size(); i++) {

			AddToCartRequest request = requests.get(i);
			FoodItem foodItem = foodItems.get(i);

			CartItem cartItem = cartItemRepository.findByCartIdAndFoodItemId(cart.getId(), foodItem.getId())
					.orElseGet(() -> {
						CartItem newItem = new CartItem();
						newItem.setCart(cart);
						newItem.setFoodItem(foodItem);
						newItem.setQuantity(0);
						return newItem;
					});

			cartItem.setQuantity(Math.addExact(cartItem.getQuantity(), request.getQuantity()));
			cartItem.setUnitPrice(foodItem.getPrice());

			cartItemRepository.save(cartItem);
		}

		log.info("Added {} reordered food items to cart for customer {}", requests.size(), customerId);

		return getCartResponse(cart.getId());
	}
}
