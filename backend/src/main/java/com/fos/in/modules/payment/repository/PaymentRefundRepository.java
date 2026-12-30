package com.fos.in.modules.payment.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.payment.entity.PaymentRefund;
import com.fos.in.modules.payment.enums.RefundStatus;

import jakarta.persistence.LockModeType;

public interface PaymentRefundRepository extends JpaRepository<PaymentRefund, Long> {

	List<PaymentRefund> findAllByPaymentIdOrderByCreatedAtDesc(Long paymentId);

	Optional<PaymentRefund> findByProviderRefundId(String providerRefundId);

	boolean existsByProviderRefundId(String providerRefundId);

	List<PaymentRefund> findAllByPaymentOrderCustomerIdOrderByCreatedAtDesc(Long customerId);

	long countByPaymentId(Long paymentId);

	@Query("""
			SELECT COALESCE(SUM(r.amount), 0)
			FROM PaymentRefund r
			WHERE r.payment.id = :paymentId
			AND r.refundStatus IN :statuses
			""")
	BigDecimal sumRefundAmountByPaymentIdAndStatuses(@Param("paymentId") Long paymentId,
			@Param("statuses") List<RefundStatus> statuses);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
			SELECT r
			FROM PaymentRefund r
			WHERE r.providerRefundId = :refundId
			""")
	Optional<PaymentRefund> findByProviderRefundIdForUpdate(@Param("refundId") String refundId);

	Optional<PaymentRefund> findByPaymentIdAndIdempotencyKey(Long paymentId, String idempotencyKey);

	long countByRefundStatus(RefundStatus refundStatus);

	@Query("""
			SELECT COALESCE(SUM(r.amount), 0)
			FROM PaymentRefund r
			WHERE r.refundStatus = :status
			""")
	BigDecimal sumRefundAmountByStatus(@Param("status") RefundStatus status);

	@Query("""
			SELECT r FROM PaymentRefund r
			WHERE (
			    :search IS NULL
			    OR LOWER(r.providerRefundId) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(r.payment.order.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(r.payment.order.customer.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(r.payment.order.customer.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR r.payment.order.customer.phone LIKE CONCAT('%', :search, '%')
			)
			AND (:refundStatus IS NULL OR r.refundStatus = :refundStatus)
			AND (:startDate IS NULL OR r.createdAt >= :startDate)
			AND (:endDate IS NULL OR r.createdAt < :endDate)
			""")
	Page<PaymentRefund> searchAdminRefunds(@Param("search") String search,
			@Param("refundStatus") RefundStatus refundStatus, @Param("startDate") LocalDateTime startDate,
			@Param("endDate") LocalDateTime endDate, Pageable pageable);

	@Query("""
			SELECT COALESCE(SUM(r.amount), 0)
			FROM PaymentRefund r
			WHERE r.createdAt >= :start
			  AND r.createdAt < :end
			  AND r.refundStatus = :status
			""")
	BigDecimal sumRefundsForPeriod(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
			@Param("status") RefundStatus status);
}