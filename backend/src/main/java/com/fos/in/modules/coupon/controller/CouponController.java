
package com.fos.in.modules.coupon.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.coupon.dto.ApplyCouponRequest;
import com.fos.in.modules.coupon.dto.CouponRequest;
import com.fos.in.modules.coupon.dto.CouponResponse;
import com.fos.in.modules.coupon.dto.CouponValidationResponse;
import com.fos.in.modules.coupon.service.CouponService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
public class CouponController {

	private final CouponService couponService;

	// Create coupon
	@PostMapping
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	public ResponseEntity<CouponResponse> createCoupon(@Valid @RequestBody CouponRequest request,
			@AuthenticationPrincipal Jwt jwt) {

		Long userId = getUserId(jwt);

		CouponResponse response = couponService.createCoupon(request, userId);

		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	// Update coupon
	@PutMapping("/{couponId}")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	public ResponseEntity<CouponResponse> updateCoupon(@PathVariable Long couponId,
			@Valid @RequestBody CouponRequest request, @AuthenticationPrincipal Jwt jwt) {

		Long userId = getUserId(jwt);

		CouponResponse response = couponService.updateCoupon(couponId, request, userId);

		return ResponseEntity.ok(response);
	}

	// Deactivate coupon
	@PatchMapping("/{couponId}/deactivate")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	public ResponseEntity<Void> deactivateCoupon(@PathVariable Long couponId, @AuthenticationPrincipal Jwt jwt) {

		Long userId = getUserId(jwt);

		couponService.deactivateCoupon(couponId, userId);

		return ResponseEntity.noContent().build();
	}

	// Get coupons managed by the authenticated user
	@GetMapping("/my")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	public ResponseEntity<List<CouponResponse>> getMyCoupons(@AuthenticationPrincipal Jwt jwt) {

		Long userId = getUserId(jwt);

		return ResponseEntity.ok(couponService.getMyCoupons(userId));
	}

	// Validate coupon before checkout
	@PostMapping("/validate")
	@PreAuthorize("hasRole('CUSTOMER')")
	public ResponseEntity<CouponValidationResponse> validateCoupon(@Valid @RequestBody ApplyCouponRequest request,
			@RequestParam BigDecimal subtotal, @RequestParam Long kitchenId, @AuthenticationPrincipal Jwt jwt) {

		Long customerId = getUserId(jwt);

		CouponValidationResponse response = couponService.validateCoupon(request, customerId, subtotal, kitchenId);

		return ResponseEntity.ok(response);
	}

	private Long getUserId(Jwt jwt) {

		if (jwt == null || jwt.getClaims().get("userId") == null) {
			throw new IllegalStateException("Authenticated user ID not found in JWT");
		}

		Object userIdClaim = jwt.getClaims().get("userId");

		if (userIdClaim instanceof Number number) {
			return number.longValue();
		}

		return Long.parseLong(userIdClaim.toString());
	}
}
