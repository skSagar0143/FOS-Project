
package com.fos.in.modules.review.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.fos.in.modules.review.dto.CreateFoodItemReviewRequest;
import com.fos.in.modules.review.dto.CreateKitchenReviewRequest;
import com.fos.in.modules.review.dto.RatingSummaryResponse;
import com.fos.in.modules.review.dto.ReviewResponse;

public interface ReviewService {

	ReviewResponse createKitchenReview(Long customerId, CreateKitchenReviewRequest request);

	ReviewResponse createFoodItemReview(Long customerId, CreateFoodItemReviewRequest request);

	ReviewResponse updateKitchenReview(Long customerId, Long reviewId, Integer rating, String comment);

	ReviewResponse updateFoodItemReview(Long customerId, Long reviewId, Integer rating, String comment);

	void deleteKitchenReview(Long customerId, Long reviewId);

	void deleteFoodItemReview(Long customerId, Long reviewId);

	Page<ReviewResponse> getKitchenReviews(Long kitchenId, Pageable pageable);

	Page<ReviewResponse> getFoodItemReviews(Long foodItemId, Pageable pageable);

	Page<ReviewResponse> getMyReviews(Long customerId, Pageable pageable);

	RatingSummaryResponse getKitchenRatingSummary(Long kitchenId);

	RatingSummaryResponse getFoodItemRatingSummary(Long foodItemId);

	void moderateKitchenReview(Long userId, Long reviewId, Boolean visible);

	void moderateFoodItemReview(Long userId, Long reviewId, Boolean visible);
}
