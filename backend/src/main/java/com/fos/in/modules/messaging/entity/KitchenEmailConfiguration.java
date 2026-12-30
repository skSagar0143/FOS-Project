
package com.fos.in.modules.messaging.entity;

import org.hibernate.annotations.TenantId;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "kitchen_email_configurations", uniqueConstraints = @UniqueConstraint(name = "uk_kitchen_email_config", columnNames = "kitchen_id"))
@Getter
@Setter
@NoArgsConstructor
public class KitchenEmailConfiguration {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "kitchen_id", nullable = false)
	private Long kitchenId;

	@Column(nullable = false, length = 255)
	private String smtpHost;

	@Column(nullable = false)
	private Integer smtpPort;

	@Column(nullable = false, length = 255)
	private String smtpUsername;

	@Column(name = "smtp_password_encrypted", nullable = false, length = 2000)
	private String smtpPasswordEncrypted;

	@Column(nullable = false, length = 255)
	private String fromEmail;

	@Column(nullable = false, length = 150)
	private String fromName;

	@Column(nullable = false)
	private Boolean startTls = true;

	@Column(nullable = false)
	private Boolean enabled = false;

	@Column(nullable = false)
	private LocalDateTime createdAt;

	@Column(nullable = false)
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
