
package com.fos.in.modules.order.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.admin.projection.AdminKitchenPerformanceProjection;
import com.fos.in.modules.dashboard.projection.RecentOrderProjection;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.OrderStatus;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.report.projection.PaymentMethodProjection;
import com.fos.in.modules.report.projection.RevenuePeriodProjection;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {

	Optional<CustomerOrder> findByOrderNumber(String orderNumber);

	Optional<CustomerOrder> findByIdAndCustomerId(Long id, Long customerId);

	List<CustomerOrder> findAllByCustomerIdOrderByCreatedAtDesc(Long customerId);

	boolean existsByOrderNumber(String orderNumber);

	List<CustomerOrder> findAllByOrderByCreatedAtDesc();

	List<CustomerOrder> findAllByStatusOrderByCreatedAtAsc(OrderStatus status);

	long countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(LocalDateTime start, LocalDateTime end);

	long countByStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(OrderStatus status, LocalDateTime start,
			LocalDateTime end);

	@Query("""
			SELECT COALESCE(SUM(o.totalAmount), 0)
			FROM CustomerOrder o
			WHERE o.createdAt >= :start
			  AND o.createdAt < :end
			  AND o.paymentStatus IN :paymentStatuses
			""")
	BigDecimal getGrossPaidRevenue(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
			@Param("paymentStatuses") List<PaymentStatus> paymentStatuses);

	@Query("""
			SELECT COUNT(DISTINCT o.customer.id)
			FROM CustomerOrder o
			WHERE o.createdAt >= :start
			  AND o.createdAt < :end
			""")
	long countDistinctCustomersToday(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

	@Query("""
			SELECT
			    o.orderNumber AS orderNumber,
			    o.customer.fullName AS customerName,
			    o.status AS status,
			    o.totalAmount AS totalAmount,
			    o.createdAt AS createdAt
			FROM CustomerOrder o
			WHERE o.createdAt >= :start
			  AND o.createdAt < :end
			ORDER BY o.createdAt DESC
			""")
	List<RecentOrderProjection> findRecentOrdersToday(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end, org.springframework.data.domain.Pageable pageable);

	// Revenue grouped by day
	@Query(value = """
			SELECT
			    DATE_FORMAT(created_at, '%Y-%m-%d') AS period,
			    COUNT(id) AS totalOrders,
			    COALESCE(SUM(total_amount), 0) AS revenue
			FROM customer_orders
			WHERE created_at >= :start
			  AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY DATE(created_at)
			ORDER BY DATE(created_at)
			""", nativeQuery = true)
	List<RevenuePeriodProjection> getDailyRevenue(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

	// Revenue grouped by week
	@Query(value = """
			SELECT
			    DATE_FORMAT(created_at, '%x-W%v') AS period,
			    COUNT(id) AS totalOrders,
			    COALESCE(SUM(total_amount), 0) AS revenue
			FROM customer_orders
			WHERE created_at >= :start
			  AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY YEARWEEK(created_at, 3)
			ORDER BY YEARWEEK(created_at, 3)
			""", nativeQuery = true)
	List<RevenuePeriodProjection> getWeeklyRevenue(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end);

	// Revenue grouped by month
	@Query(value = """
			SELECT
			    DATE_FORMAT(created_at, '%Y-%m') AS period,
			    COUNT(id) AS totalOrders,
			    COALESCE(SUM(total_amount), 0) AS revenue
			FROM customer_orders
			WHERE created_at >= :start
			  AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY YEAR(created_at), MONTH(created_at)
			ORDER BY YEAR(created_at), MONTH(created_at)
			""", nativeQuery = true)
	List<RevenuePeriodProjection> getMonthlyRevenue(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end);

	// Paid order statistics
	long countByCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(LocalDateTime start, LocalDateTime end,
			List<PaymentStatus> paymentStatuses);

	// Paid revenue order count, used for average order value
	@Query("""
			SELECT COALESCE(SUM(o.totalAmount), 0)
			FROM CustomerOrder o
			WHERE o.createdAt >= :start
			  AND o.createdAt < :end
			  AND o.paymentStatus IN :paymentStatuses
			""")
	BigDecimal getPaidRevenueForPeriod(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
			@Param("paymentStatuses") List<PaymentStatus> paymentStatuses);

	// Payment method breakdown
	@Query(value = """
			SELECT
			    payment_method AS paymentMethod,
			    COUNT(id) AS totalOrders,
			    COALESCE(SUM(total_amount), 0) AS totalAmount
			FROM customer_orders
			WHERE created_at >= :start
			  AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY payment_method
			ORDER BY payment_method
			""", nativeQuery = true)
	List<PaymentMethodProjection> getPaymentMethodBreakdown(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end);

	Page<CustomerOrder> findAllByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);

	long countByStatus(OrderStatus status);

	@Query("""
			SELECT o
			FROM CustomerOrder o
			WHERE (
			    :search IS NULL
			    OR LOWER(o.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(o.customer.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(o.customer.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR o.customer.phone LIKE CONCAT('%', :search, '%')
			)
			AND (:orderStatus IS NULL OR o.status = :orderStatus)
			AND (:paymentStatus IS NULL OR o.paymentStatus = :paymentStatus)
			AND (:paymentMethod IS NULL OR o.paymentMethod = :paymentMethod)
			AND (:startDate IS NULL OR o.createdAt >= :startDate)
			AND (:endDate IS NULL OR o.createdAt < :endDate)
			""")
	Page<CustomerOrder> searchAdminOrders(@Param("search") String search, @Param("orderStatus") OrderStatus orderStatus,
			@Param("paymentStatus") PaymentStatus paymentStatus, @Param("paymentMethod") PaymentMethod paymentMethod,
			@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate, Pageable pageable);

	Page<CustomerOrder> findAllByStatusInAndCreatedAtBeforeOrderByCreatedAtAsc(List<OrderStatus> statuses,
			LocalDateTime cutoff, Pageable pageable);

	long countByCustomerId(Long customerId);

	@Query("""
			SELECT COALESCE(SUM(o.totalAmount), 0)
			FROM CustomerOrder o
			WHERE o.customer.id = :customerId
			AND o.paymentStatus IN :paymentStatuses
			""")
	BigDecimal getCustomerPaidOrderValue(@Param("customerId") Long customerId,
			@Param("paymentStatuses") List<PaymentStatus> paymentStatuses);

	long countByCustomerIdAndStatus(Long customerId, OrderStatus status);

	@Query("""
			SELECT
			    o.kitchen.id AS kitchenId,
			    o.kitchen.kitchenName AS kitchenName,
			    COUNT(o.id) AS totalOrders,
			    COALESCE(SUM(
			        CASE
			            WHEN o.paymentStatus IN :paymentStatuses
			            THEN o.totalAmount
			            ELSE 0
			        END
			    ), 0) AS totalRevenue
			FROM CustomerOrder o
			WHERE o.createdAt >= :start
			  AND o.createdAt < :end
			GROUP BY o.kitchen.id, o.kitchen.kitchenName
			ORDER BY totalRevenue DESC
			""")
	List<AdminKitchenPerformanceProjection> getAdminKitchenPerformance(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end, @Param("paymentStatuses") List<PaymentStatus> paymentStatuses);

	@Query(value = """
			SELECT COUNT(*)
			FROM (
			    SELECT customer_id
			    FROM customer_orders
			    WHERE created_at >= :start
			      AND created_at < :end
			    GROUP BY customer_id
			    HAVING COUNT(id) > 1
			) AS repeat_customers
			""", nativeQuery = true)
	long countRepeatCustomers(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);


	@Query("""
			SELECT DISTINCT o
			FROM CustomerOrder o
			LEFT JOIN FETCH o.items item
			LEFT JOIN FETCH item.foodItem
			WHERE o.kitchen.id = :kitchenId
			  AND (:status IS NULL OR o.status = :status)
			  AND (:search IS NULL
			       OR LOWER(o.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
			       OR LOWER(o.customer.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			       OR LOWER(o.customer.email) LIKE LOWER(CONCAT('%', :search, '%'))
			       OR o.customer.phone LIKE CONCAT('%', :search, '%'))
			  AND (:startDate IS NULL OR o.createdAt >= :startDate)
			  AND (:endDate IS NULL OR o.createdAt < :endDate)
			ORDER BY o.createdAt DESC
			""")
	List<CustomerOrder> findKitchenOrders(@Param("kitchenId") Long kitchenId,
			@Param("status") OrderStatus status, @Param("search") String search,
			@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

	Optional<CustomerOrder> findByIdAndKitchenId(Long orderId, Long kitchenId);

	long countByKitchenIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(Long kitchenId, LocalDateTime start,
			LocalDateTime end);

	long countByKitchenIdAndStatusAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(Long kitchenId, OrderStatus status,
			LocalDateTime start, LocalDateTime end);

	@Query("""
			SELECT COALESCE(SUM(o.totalAmount), 0)
			FROM CustomerOrder o
			WHERE o.kitchen.id = :kitchenId
			  AND o.createdAt >= :start
			  AND o.createdAt < :end
			  AND o.paymentStatus IN :paymentStatuses
			""")
	BigDecimal getGrossPaidRevenue(@Param("kitchenId") Long kitchenId, @Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end, @Param("paymentStatuses") List<PaymentStatus> paymentStatuses);

	@Query("""
			SELECT COUNT(DISTINCT o.customer.id)
			FROM CustomerOrder o
			WHERE o.kitchen.id = :kitchenId
			  AND o.createdAt >= :start
			  AND o.createdAt < :end
			""")
	long countDistinctCustomersToday(@Param("kitchenId") Long kitchenId, @Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end);

	@Query("""
			SELECT
			    o.orderNumber AS orderNumber,
			    o.customer.fullName AS customerName,
			    o.status AS status,
			    o.totalAmount AS totalAmount,
			    o.createdAt AS createdAt
			FROM CustomerOrder o
			WHERE o.kitchen.id = :kitchenId
			  AND o.createdAt >= :start
			  AND o.createdAt < :end
			ORDER BY o.createdAt DESC
			""")
	List<RecentOrderProjection> findRecentOrdersToday(@Param("kitchenId") Long kitchenId,
			@Param("start") LocalDateTime start, @Param("end") LocalDateTime end, Pageable pageable);


	// Kitchen-scoped report queries. All kitchen dashboards must use these methods
	// instead of the platform-wide aggregates above.
	long countByKitchenIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanAndPaymentStatusIn(
			Long kitchenId, LocalDateTime start, LocalDateTime end, List<PaymentStatus> paymentStatuses);

	@Query(value = """
			SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS period,
			       COUNT(id) AS totalOrders,
			       COALESCE(SUM(total_amount), 0) AS revenue
			FROM customer_orders
			WHERE kitchen_id = :kitchenId AND created_at >= :start AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY DATE(created_at) ORDER BY DATE(created_at)
			""", nativeQuery = true)
	List<RevenuePeriodProjection> getKitchenDailyRevenue(@Param("kitchenId") Long kitchenId,
			@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

	@Query(value = """
			SELECT DATE_FORMAT(created_at, '%x-W%v') AS period,
			       COUNT(id) AS totalOrders,
			       COALESCE(SUM(total_amount), 0) AS revenue
			FROM customer_orders
			WHERE kitchen_id = :kitchenId AND created_at >= :start AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY YEARWEEK(created_at, 3) ORDER BY YEARWEEK(created_at, 3)
			""", nativeQuery = true)
	List<RevenuePeriodProjection> getKitchenWeeklyRevenue(@Param("kitchenId") Long kitchenId,
			@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

	@Query(value = """
			SELECT DATE_FORMAT(created_at, '%Y-%m') AS period,
			       COUNT(id) AS totalOrders,
			       COALESCE(SUM(total_amount), 0) AS revenue
			FROM customer_orders
			WHERE kitchen_id = :kitchenId AND created_at >= :start AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY YEAR(created_at), MONTH(created_at) ORDER BY YEAR(created_at), MONTH(created_at)
			""", nativeQuery = true)
	List<RevenuePeriodProjection> getKitchenMonthlyRevenue(@Param("kitchenId") Long kitchenId,
			@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

	@Query(value = """
			SELECT payment_method AS paymentMethod, COUNT(id) AS totalOrders,
			       COALESCE(SUM(total_amount), 0) AS totalAmount
			FROM customer_orders
			WHERE kitchen_id = :kitchenId AND created_at >= :start AND created_at < :end
			  AND payment_status IN ('PAID', 'PARTIALLY_REFUNDED')
			GROUP BY payment_method ORDER BY payment_method
			""", nativeQuery = true)
	List<PaymentMethodProjection> getKitchenPaymentMethodBreakdown(@Param("kitchenId") Long kitchenId,
			@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

}
