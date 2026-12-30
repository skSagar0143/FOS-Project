package com.fos.in.modules.review.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.review.entity.FoodItemReview;
import com.fos.in.modules.review.projection.RatingSummaryProjection;

public interface FoodItemReviewRepository extends JpaRepository<FoodItemReview, Long> {

	Optional<FoodItemReview> findByOrderIdAndFoodItemId(Long orderId, Long foodItemId);

	Optional<FoodItemReview> findByIdAndCustomerId(Long id, Long customerId);

	Page<FoodItemReview> findAllByFoodItemIdAndActiveTrueAndVisibleTrue(Long foodItemId, Pageable pageable);

	Page<FoodItemReview> findAllByCustomerId(Long customerId, Pageable pageable);

	boolean existsByOrderIdAndFoodItemId(Long orderId, Long foodItemId);

	long countByFoodItemIdAndActiveTrue(Long foodItemId);

	@Query("""
			SELECT
			    AVG(r.rating) AS averageRating,
			    COUNT(r.id) AS totalReviews,
			    SUM(CASE WHEN r.rating = 5 THEN 1 ELSE 0 END) AS fiveStarCount,
			    SUM(CASE WHEN r.rating = 4 THEN 1 ELSE 0 END) AS fourStarCount,
			    SUM(CASE WHEN r.rating = 3 THEN 1 ELSE 0 END) AS threeStarCount,
			    SUM(CASE WHEN r.rating = 2 THEN 1 ELSE 0 END) AS twoStarCount,
			    SUM(CASE WHEN r.rating = 1 THEN 1 ELSE 0 END) AS oneStarCount
			FROM FoodItemReview r
			WHERE r.foodItem.id = :foodItemId
			  AND r.active = true
			  AND r.visible = true
			""")
	RatingSummaryProjection getRatingSummary(@Param("foodItemId") Long foodItemId);
}