
package com.fos.in.modules.payment.entity;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.payment.enums.RefundStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "payment_refunds", indexes = { @Index(name = "idx_refund_payment_id", columnList = "payment_id"),
		@Index(name = "idx_refund_status", columnList = "refund_status") }, uniqueConstraints = {
				@UniqueConstraint(name = "uk_payment_refund_idempotency", columnNames = { "payment_id",
						"idempotency_key" }) })
@Getter
@Setter
public class PaymentRefund {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "payment_id", nullable = false)
	private Payment payment;

	@Column(name = "provider_refund_id", unique = true, length = 100)
	private String providerRefundId;

	@Column(name = "idempotency_key", length = 100)
	private String idempotencyKey;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal amount;

	@Column(nullable = false, length = 10)
	private String currency = "INR";

	@Enumerated(EnumType.STRING)
	@Column(name = "refund_status", nullable = false, length = 20)
	private RefundStatus refundStatus;

	@Column(length = 500)
	private String reason;

	@Column(name = "failure_reason", length = 500)
	private String failureReason;

	private LocalDateTime processedAt;

	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;

	@PrePersist
	protected void onCreate() {
		createdAt = LocalDateTime.now();
		updatedAt = LocalDateTime.now();
	}

	@PreUpdate
	protected void onUpdate() {
		updatedAt = LocalDateTime.now();
	}

	@TenantId
	@Column(name = "tenant_id", nullable = false, length = 64, updatable = false)
	private String tenantId;
}
