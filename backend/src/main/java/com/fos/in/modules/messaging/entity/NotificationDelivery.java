
package com.fos.in.modules.messaging.entity;

import org.hibernate.annotations.TenantId;
import java.time.LocalDateTime;

import com.fos.in.modules.messaging.enums.NotificationChannel;
import com.fos.in.modules.messaging.enums.NotificationDeliveryStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "notification_deliveries", indexes = {
		@Index(name = "idx_delivery_status_next_attempt", columnList = "status,next_attempt_at"),
		@Index(name = "idx_delivery_created_at", columnList = "created_at"),
		@Index(name = "idx_delivery_kitchen_id", columnList = "kitchen_id") })
@Getter
@Setter
@NoArgsConstructor
public class NotificationDelivery {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "notification_id")
	private Long notificationId;

	// Null for platform emails such as OTP and password reset.
	private Long kitchenId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private NotificationChannel channel;

	@Column(nullable = false, length = 2000)
	private String destination;

	@Column(length = 200)
	private String subject;

	@Column(nullable = false, length = 5000)
	private String message;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private NotificationDeliveryStatus status = NotificationDeliveryStatus.PENDING;

	@Column(nullable = false)
	private Integer attempts = 0;

	@Column(name = "max_attempts", nullable = false)
	private Integer maxAttempts = 5;

	@Column(name = "next_attempt_at")
	private LocalDateTime nextAttemptAt;

	@Column(name = "sent_at")
	private LocalDateTime sentAt;

	@Column(name = "last_error", length = 1000)
	private String lastError;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt;

	@PrePersist
	protected void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		createdAt = now;
		updatedAt = now;

		if (nextAttemptAt == null) {
			nextAttemptAt = now;
		}
	}

	@PreUpdate
	protected void onUpdate() {
		updatedAt = LocalDateTime.now();
	}

	@TenantId
	@Column(name = "tenant_id", nullable = false, length = 64, updatable = false)
	private String tenantId;
}
