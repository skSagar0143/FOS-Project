package com.fos.in.modules.review.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.review.entity.KitchenReview;
import com.fos.in.modules.review.projection.MyReviewProjection;
import com.fos.in.modules.review.projection.RatingSummaryProjection;

public interface KitchenReviewRepository extends JpaRepository<KitchenReview, Long> {

	Optional<KitchenReview> findByOrderId(Long orderId);

	Optional<KitchenReview> findByIdAndCustomerId(Long id, Long customerId);

	Page<KitchenReview> findAllByKitchenIdAndActiveTrueAndVisibleTrue(Long kitchenId, Pageable pageable);

	Page<KitchenReview> findAllByCustomerId(Long customerId, Pageable pageable);

	boolean existsByOrderId(Long orderId);

	long countByKitchenIdAndActiveTrue(Long kitchenId);

	@Query("""
			SELECT
			    AVG(r.rating) AS averageRating,
			    COUNT(r.id) AS totalReviews,
			    SUM(CASE WHEN r.rating = 5 THEN 1 ELSE 0 END) AS fiveStarCount,
			    SUM(CASE WHEN r.rating = 4 THEN 1 ELSE 0 END) AS fourStarCount,
			    SUM(CASE WHEN r.rating = 3 THEN 1 ELSE 0 END) AS threeStarCount,
			    SUM(CASE WHEN r.rating = 2 THEN 1 ELSE 0 END) AS twoStarCount,
			    SUM(CASE WHEN r.rating = 1 THEN 1 ELSE 0 END) AS oneStarCount
			FROM KitchenReview r
			WHERE r.kitchen.id = :kitchenId
			  AND r.active = true
			  AND r.visible = true
			""")
	RatingSummaryProjection getRatingSummary(@Param("kitchenId") Long kitchenId);

	@Query(value = """
			SELECT *
			FROM (
			    SELECT
			        kr.id AS id,
			        kr.order_id AS orderId,
			        kr.customer_id AS customerId,
			        u.full_name AS customerName,
			        kr.kitchen_id AS kitchenId,
			        k.kitchen_name AS kitchenName,
			        CAST(NULL AS SIGNED) AS foodItemId,
			        CAST(NULL AS CHAR) AS foodItemName,
			        kr.rating AS rating,
			        kr.comment AS comment,
			        kr.created_at AS createdAt,
			        kr.updated_at AS updatedAt
			    FROM kitchen_reviews kr
			    INNER JOIN users u ON u.id = kr.customer_id
			    INNER JOIN kitchens k ON k.id = kr.kitchen_id
			    WHERE kr.customer_id = :customerId
			      AND kr.active = true
			      AND kr.visible = true

			    UNION ALL

			    SELECT
			        fr.id AS id,
			        fr.order_id AS orderId,
			        fr.customer_id AS customerId,
			        u.full_name AS customerName,
			        k.id AS kitchenId,
			        k.kitchen_name AS kitchenName,
			        fr.food_item_id AS foodItemId,
			        fi.name AS foodItemName,
			        fr.rating AS rating,
			        fr.comment AS comment,
			        fr.created_at AS createdAt,
			        fr.updated_at AS updatedAt
			    FROM food_item_reviews fr
			    INNER JOIN users u ON u.id = fr.customer_id
			    INNER JOIN customer_orders o ON o.id = fr.order_id
			    INNER JOIN kitchens k ON k.id = o.kitchen_id
			    INNER JOIN food_items fi ON fi.id = fr.food_item_id
			    WHERE fr.customer_id = :customerId
			      AND fr.active = true
			      AND fr.visible = true
			) AS all_reviews
			ORDER BY createdAt DESC
			""", countQuery = """
			SELECT
			    (
			        SELECT COUNT(*)
			        FROM kitchen_reviews
			        WHERE customer_id = :customerId
			          AND active = true
			          AND visible = true
			    )
			    +
			    (
			        SELECT COUNT(*)
			        FROM food_item_reviews
			        WHERE customer_id = :customerId
			          AND active = true
			          AND visible = true
			    )
			""", nativeQuery = true)
	Page<MyReviewProjection> findAllCustomerReviews(@Param("customerId") Long customerId, Pageable pageable);
}