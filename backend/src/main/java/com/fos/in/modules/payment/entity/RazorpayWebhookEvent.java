package com.fos.in.modules.payment.entity;

import org.hibernate.annotations.TenantId;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "razorpay_webhook_events")
@Getter
@Setter
public class RazorpayWebhookEvent {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 100)
	private String eventId;

	@Column(nullable = false, length = 100)
	private String eventType;

	@Column(nullable = false)
	private LocalDateTime processedAt;

	@PrePersist
	protected void onCreate() {
		processedAt = LocalDateTime.now();
	}

	@TenantId
	@Column(name = "tenant_id", nullable = false, length = 64, updatable = false)
	private String tenantId;
}
