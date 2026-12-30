
package com.fos.in.modules.coupon.entity;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.user.entity.User;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "coupon_usages", indexes = {
		@Index(name = "idx_coupon_usage_customer", columnList = "coupon_id,customer_id"),
		@Index(name = "idx_coupon_usage_order", columnList = "order_id") })
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CouponUsage {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "coupon_id", nullable = false)
	private Coupon coupon;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "customer_id", nullable = false)
	private User customer;

	@OneToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "order_id", nullable = false, unique = true)
	private CustomerOrder order;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal discountAmount;

	@Column(nullable = false, updatable = false)
	private LocalDateTime usedAt;

	@Builder.Default
	@Column(nullable = false)
	private Boolean released = false;

	private LocalDateTime releasedAt;

	@PrePersist
	protected void onCreate() {
		usedAt = LocalDateTime.now();

		if (released == null) {
			released = false;
		}
	}

	@TenantId
	@Column(name = "tenant_id", nullable = false, length = 64, updatable = false)
	private String tenantId;
}
