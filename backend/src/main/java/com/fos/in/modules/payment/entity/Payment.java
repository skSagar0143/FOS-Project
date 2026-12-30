package com.fos.in.modules.payment.entity;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.enums.PaymentMethod;
import com.fos.in.modules.order.enums.PaymentStatus;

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
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "payments", indexes = { @Index(name = "idx_payment_order_id", columnList = "order_id"),
		@Index(name = "idx_payment_status", columnList = "payment_status"),
		@Index(name = "idx_payment_provider_order_id", columnList = "provider_order_id") })
@Getter
@Setter
public class Payment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "order_id", nullable = false)
	private CustomerOrder order;

	@Enumerated(EnumType.STRING)
	@Column(name = "payment_method", nullable = false, length = 20)
	private PaymentMethod paymentMethod;

	@Enumerated(EnumType.STRING)
	@Column(name = "payment_status", nullable = false, length = 20)
	private PaymentStatus paymentStatus;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal amount;

	@Column(nullable = false, length = 3)
	private String currency = "INR";

	@Column(length = 50)
	private String paymentProvider;

	@Column(name = "provider_order_id", length = 150)
	private String providerOrderId;

	@Column(name = "provider_payment_id", length = 150, unique = true)
	private String providerPaymentId;

	@Column(length = 500)
	private String failureReason;

	private LocalDateTime paidAt;

	private LocalDateTime failedAt;

	@Column(nullable = false, updatable = false)
	private LocalDateTime createdAt;

	private LocalDateTime updatedAt;

	@PrePersist
	protected void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		createdAt = now;
		updatedAt = now;
	}

	@PreUpdate
	protected void onUpdate() {
		updatedAt = LocalDateTime.now();
	}

	@TenantId
	@Column(name = "tenant_id", nullable = false, length = 64, updatable = false)
	private String tenantId;
}
