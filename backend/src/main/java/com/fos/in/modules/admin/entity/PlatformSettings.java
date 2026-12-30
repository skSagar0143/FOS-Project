package com.fos.in.modules.admin.entity;

import java.time.LocalDateTime;

import com.fos.in.modules.user.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "platform_settings")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlatformSettings {
	@Id
	private Long id;

	@Column(name = "customer_registration_enabled", nullable = false)
	private boolean customerRegistrationEnabled;

	@Column(name = "support_tickets_enabled", nullable = false)
	private boolean supportTicketsEnabled;

	@Column(name = "support_contact_email", length = 150)
	private String supportContactEmail;

	@Column(name = "support_response_sla_hours", nullable = false)
	private int supportResponseSlaHours;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "updated_by")
	private User updatedBy;

	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt;

	@PreUpdate
	void onUpdate() {
		updatedAt = LocalDateTime.now();
	}
}
