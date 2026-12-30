
package com.fos.in.modules.cart.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.cart.dto.AddToCartRequest;
import com.fos.in.modules.cart.dto.CartResponse;
import com.fos.in.modules.cart.dto.UpdateCartItemRequest;
import com.fos.in.modules.cart.service.CartService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers/cart")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class CartController {

	private final CartService cartService;

	@PostMapping("/items")
	public ResponseEntity<CartResponse> addToCart(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody AddToCartRequest request) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.status(HttpStatus.CREATED).body(cartService.addToCart(customerId, request));
	}

	@GetMapping
	public ResponseEntity<CartResponse> getCart(@AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(cartService.getCart(customerId));
	}

	@PatchMapping("/items/{cartItemId}")
	public ResponseEntity<CartResponse> updateCartItem(@AuthenticationPrincipal Jwt jwt, @PathVariable Long cartItemId,
			@Valid @RequestBody UpdateCartItemRequest request) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(cartService.updateCartItem(customerId, cartItemId, request));
	}

	@DeleteMapping("/items/{cartItemId}")
	public ResponseEntity<CartResponse> removeCartItem(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long cartItemId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(cartService.removeCartItem(customerId, cartItemId));
	}

	@DeleteMapping
	public ResponseEntity<Void> clearCart(@AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		cartService.clearCart(customerId);

		return ResponseEntity.noContent().build();
	}
}
