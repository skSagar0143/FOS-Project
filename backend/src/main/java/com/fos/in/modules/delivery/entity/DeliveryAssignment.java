package com.fos.in.modules.delivery.entity;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.delivery.enums.DeliveryAssignmentStatus;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.user.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "delivery_assignments", uniqueConstraints = {
		@UniqueConstraint(name = "uk_delivery_assignment_order", columnNames = "order_id") })
@Getter
@Setter
public class DeliveryAssignment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@OneToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "order_id", nullable = false)
	private CustomerOrder order;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "delivery_person_id", nullable = false)
	private User deliveryPerson;

	@Column(nullable = false)
	private LocalDateTime assignedAt;

	@Enumerated(EnumType.STRING)
	@Column(length = 20)
	private DeliveryAssignmentStatus assignmentStatus;

	@Column(length = 500)
	private String rejectionReason;

	private LocalDateTime acceptedAt;

	private LocalDateTime rejectedAt;

	private LocalDateTime pickedUpAt;

	private LocalDateTime deliveredAt;

	@Column(length = 500)
	private String deliveryNote;

	@Column(precision = 10, scale = 7)
	private BigDecimal currentLatitude;

	@Column(precision = 10, scale = 7)
	private BigDecimal currentLongitude;

	private LocalDateTime locationUpdatedAt;

	@PrePersist
	protected void onCreate() {
		assignedAt = LocalDateTime.now();
		if (assignmentStatus == null) {
			assignmentStatus = DeliveryAssignmentStatus.ASSIGNED;
		}
	}

	@TenantId
	@Column(name = "tenant_id", nullable = false, length = 64, updatable = false)
	private String tenantId;
}