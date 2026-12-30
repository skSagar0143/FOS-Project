
package com.fos.in.modules.payment.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.admin.projection.AdminPaymentStatusProjection;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;
import com.fos.in.modules.payment.entity.Payment;

import jakarta.persistence.LockModeType;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

	List<Payment> findAllByOrderIdOrderByCreatedAtDesc(Long orderId);

	Optional<Payment> findByProviderPaymentId(String providerPaymentId);

	Optional<Payment> findByProviderOrderId(String providerOrderId);

	List<Payment> findAllByOrderCustomerIdOrderByCreatedAtDesc(Long customerId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
			SELECT p
			FROM Payment p
			WHERE p.providerOrderId = :providerOrderId
			""")
	Optional<Payment> findByProviderOrderIdForUpdate(@Param("providerOrderId") String providerOrderId);

	Optional<Payment> findByIdAndOrderCustomerId(Long paymentId, Long customerId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
			SELECT p
			FROM Payment p
			WHERE p.id = :paymentId
			""")
	Optional<Payment> findByIdForUpdate(@Param("paymentId") Long paymentId);

	@Query("""
			SELECT p FROM Payment p
			WHERE (
			    :search IS NULL
			    OR LOWER(p.order.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(p.order.customer.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(p.order.customer.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR p.order.customer.phone LIKE CONCAT('%', :search, '%')
			    OR LOWER(p.providerOrderId) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(p.providerPaymentId) LIKE LOWER(CONCAT('%', :search, '%'))
			)
			AND (:paymentStatus IS NULL OR p.paymentStatus = :paymentStatus)
			AND (:paymentMethod IS NULL OR p.paymentMethod = :paymentMethod)
			AND (:startDate IS NULL OR p.createdAt >= :startDate)
			AND (:endDate IS NULL OR p.createdAt < :endDate)
			""")
	Page<Payment> searchAdminPayments(@Param("search") String search,
			@Param("paymentStatus") PaymentStatus paymentStatus, @Param("paymentMethod") PaymentMethod paymentMethod,
			@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate, Pageable pageable);

	@Query("""
			SELECT
			    p.paymentStatus AS paymentStatus,
			    COUNT(p.id) AS totalPayments,
			    COALESCE(SUM(p.amount), 0) AS totalAmount
			FROM Payment p
			WHERE p.createdAt >= :start
			  AND p.createdAt < :end
			GROUP BY p.paymentStatus
			ORDER BY p.paymentStatus
			""")
	List<AdminPaymentStatusProjection> getAdminPaymentStatusBreakdown(@Param("start") LocalDateTime start,
			@Param("end") LocalDateTime end);
}
