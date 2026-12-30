package com.fos.in.modules.order.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.order.entity.OrderItem;
import com.fos.in.modules.report.projection.BestSellingFoodProjection;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

	List<OrderItem> findAllByOrderId(Long orderId);

	void deleteAllByOrderId(Long orderId);

	boolean existsByOrderIdAndFoodItemId(Long orderId, Long foodItemId);

	@Query(value = """
			SELECT
			    oi.food_name AS foodName,
			    SUM(oi.quantity) AS quantitySold,
			    SUM(oi.total_price) AS totalRevenue
			FROM order_items oi
			INNER JOIN customer_orders o ON o.id = oi.order_id
			WHERE o.created_at >= :start
			  AND o.created_at < :end
			  AND o.status NOT IN ('CANCELLED', 'REJECTED')
			GROUP BY oi.food_name
			ORDER BY quantitySold DESC
			""", nativeQuery = true)
	List<BestSellingFoodProjection> findBestSellingFoods(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end, Pageable pageable);

	@Query(value = """
			SELECT oi.food_name AS foodName, SUM(oi.quantity) AS quantitySold,
			       SUM(oi.total_price) AS totalRevenue
			FROM order_items oi
			INNER JOIN customer_orders o ON o.id = oi.order_id
			WHERE o.kitchen_id = :kitchenId AND o.created_at >= :start AND o.created_at < :end
			  AND o.status NOT IN ('CANCELLED', 'REJECTED')
			GROUP BY oi.food_name ORDER BY quantitySold DESC
			""", nativeQuery = true)
	List<BestSellingFoodProjection> findBestSellingFoodsForKitchen(@Param("kitchenId") Long kitchenId,
			@Param("start") LocalDateTime start, @Param("end") LocalDateTime end, Pageable pageable);
}
