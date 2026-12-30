package com.fos.in.modules.review.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.review.dto.CreateFoodItemReviewRequest;
import com.fos.in.modules.review.dto.CreateKitchenReviewRequest;
import com.fos.in.modules.review.dto.RatingSummaryResponse;
import com.fos.in.modules.review.dto.ReviewResponse;
import com.fos.in.modules.review.dto.UpdateReviewRequest;
import com.fos.in.modules.review.dto.UpdateReviewVisibilityRequest;
import com.fos.in.modules.review.service.ReviewService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
@Validated
public class ReviewController {

	private final ReviewService reviewService;

	// Create kitchen review
	@PostMapping("/kitchen")
	@PreAuthorize("hasRole('CUSTOMER')")
	@ResponseStatus(HttpStatus.CREATED)
	public ReviewResponse createKitchenReview(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody CreateKitchenReviewRequest request) {

		return reviewService.createKitchenReview(getUserId(jwt), request);
	}

	// Create food item review
	@PostMapping("/food-item")
	@PreAuthorize("hasRole('CUSTOMER')")
	@ResponseStatus(HttpStatus.CREATED)
	public ReviewResponse createFoodItemReview(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody CreateFoodItemReviewRequest request) {

		return reviewService.createFoodItemReview(getUserId(jwt), request);
	}

	// Update kitchen review
	@PutMapping("/kitchen/{reviewId}")
	@PreAuthorize("hasRole('CUSTOMER')")
	public ReviewResponse updateKitchenReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long reviewId,
			@Valid @RequestBody UpdateReviewRequest request) {

		return reviewService.updateKitchenReview(getUserId(jwt), reviewId, request.getRating(), request.getComment());
	}

	// Update food item review
	@PutMapping("/food-item/{reviewId}")
	@PreAuthorize("hasRole('CUSTOMER')")
	public ReviewResponse updateFoodItemReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long reviewId,
			@Valid @RequestBody UpdateReviewRequest request) {

		return reviewService.updateFoodItemReview(getUserId(jwt), reviewId, request.getRating(), request.getComment());
	}

	// Delete kitchen review
	@DeleteMapping("/kitchen/{reviewId}")
	@PreAuthorize("hasRole('CUSTOMER')")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteKitchenReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long reviewId) {

		reviewService.deleteKitchenReview(getUserId(jwt), reviewId);
	}

	// Delete food item review
	@DeleteMapping("/food-item/{reviewId}")
	@PreAuthorize("hasRole('CUSTOMER')")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteFoodItemReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long reviewId) {

		reviewService.deleteFoodItemReview(getUserId(jwt), reviewId);
	}

	// Get kitchen reviews
	@GetMapping("/kitchen/{kitchenId}")
	public Page<ReviewResponse> getKitchenReviews(@PathVariable Long kitchenId,
			@PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {

		return reviewService.getKitchenReviews(kitchenId, pageable);
	}

	// Get food item reviews
	@GetMapping("/food-item/{foodItemId}")
	public Page<ReviewResponse> getFoodItemReviews(@PathVariable Long foodItemId,
			@PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {

		return reviewService.getFoodItemReviews(foodItemId, pageable);
	}

	// Get logged-in customer's reviews
	@GetMapping("/my-reviews")
	@PreAuthorize("hasRole('CUSTOMER')")
	public Page<ReviewResponse> getMyReviews(@AuthenticationPrincipal Jwt jwt,
			@PageableDefault(size = 10, sort = "createdAt") Pageable pageable) {

		return reviewService.getMyReviews(getUserId(jwt), pageable);
	}

	// Get kitchen rating summary
	@GetMapping("/kitchen/{kitchenId}/summary")
	public RatingSummaryResponse getKitchenRatingSummary(@PathVariable Long kitchenId) {

		return reviewService.getKitchenRatingSummary(kitchenId);
	}

	// Get food item rating summary
	@GetMapping("/food-item/{foodItemId}/summary")
	public RatingSummaryResponse getFoodItemRatingSummary(@PathVariable Long foodItemId) {

		return reviewService.getFoodItemRatingSummary(foodItemId);
	}

	private Long getUserId(Jwt jwt) {
		return jwt.getClaim("userId");
	}

	// Moderate kitchen review visibility
	@PutMapping("/kitchen/{reviewId}/visibility")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void moderateKitchenReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long reviewId,
			@Valid @RequestBody UpdateReviewVisibilityRequest request) {

		reviewService.moderateKitchenReview(getUserId(jwt), reviewId, request.getVisible());
	}

	// Moderate food item review visibility
	@PutMapping("/food-item/{reviewId}/visibility")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void moderateFoodItemReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long reviewId,
			@Valid @RequestBody UpdateReviewVisibilityRequest request) {

		reviewService.moderateFoodItemReview(getUserId(jwt), reviewId, request.getVisible());
	}
}