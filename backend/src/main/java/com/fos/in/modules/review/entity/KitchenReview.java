
package com.fos.in.modules.review.entity;

import org.hibernate.annotations.TenantId;
import java.time.LocalDateTime;

import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.user.entity.User;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "kitchen_reviews", uniqueConstraints = {
		@UniqueConstraint(name = "uk_kitchen_review_order", columnNames = "order_id") }, indexes = {
				@Index(name = "idx_kitchen_review_kitchen", columnList = "kitchen_id"),
				@Index(name = "idx_kitchen_review_customer", columnList = "customer_id") })
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KitchenReview {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "kitchen_id", nullable = false)
	private Kitchen kitchen;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "customer_id", nullable = false)
	private User customer;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "order_id", nullable = false, unique = true)
	private CustomerOrder order;

	@Column(nullable = false)
	private Integer rating;

	@Column(length = 1000)
	private String comment;

	@Column(nullable = false)
	@Builder.Default
	private Boolean active = true;

	@Column(nullable = false)
	@Builder.Default
	private Boolean visible = true;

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
