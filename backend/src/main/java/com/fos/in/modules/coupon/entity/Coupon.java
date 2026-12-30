
package com.fos.in.modules.coupon.entity;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.coupon.enums.CouponDiscountType;
import com.fos.in.modules.kitchen.entity.Kitchen;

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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "coupons", uniqueConstraints = {
		@UniqueConstraint(name = "uk_coupon_tenant_code", columnNames = {"tenant_id", "code"}) }, indexes = {
				@Index(name = "idx_coupon_active", columnList = "active"),
				@Index(name = "idx_coupon_validity", columnList = "starts_at,ends_at") })
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Coupon {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 50)
	private String code;

	@Column(length = 500)
	private String description;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private CouponDiscountType discountType;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal discountValue;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal minimumOrderAmount;

	@Column(precision = 12, scale = 2)
	private BigDecimal maximumDiscountAmount;

	private LocalDateTime startsAt;

	private LocalDateTime endsAt;

	private Integer usageLimit;

	@Builder.Default
	@Column(nullable = false)
	private Integer usagePerCustomer = 1;

	@Builder.Default
	@Column(nullable = false)
	private Integer usageCount = 0;

	@Builder.Default
	@Column(nullable = false)
	private Boolean active = true;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "kitchen_id")
	private Kitchen kitchen;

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
