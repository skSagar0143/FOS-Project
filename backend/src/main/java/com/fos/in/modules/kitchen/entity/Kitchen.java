
package com.fos.in.modules.kitchen.entity;

import org.hibernate.annotations.TenantId;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fos.in.modules.user.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "kitchens")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Kitchen {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// Business Information
	@NotBlank
	@Column(name = "kitchen_name", nullable = false, length = 250)
	private String kitchenName;

	@NotBlank
	@Column(name = "owner_name", nullable = false, length = 150)
	private String ownerName;

	@NotBlank
	@Email
	@Column(nullable = false, length = 150)
	private String email;

	@NotBlank
	@Column(nullable = false, length = 20)
	private String phone;

	@Column(name = "alternate_phone", length = 20)
	private String alternatePhone;

	// Address
	@NotBlank
	@Column(name = "address_line1", nullable = false)
	private String addressLine1;

	@Column(name = "address_line2")
	private String addressLine2;

	private String landmark;

	// FSSAI License
	@Column(name = "fssai_license_number", length = 50)
	private String fssaiLicenseNumber;

	@Column(name = "fssai_license_document_url", length = 500)
	private String fssaiLicenseDocumentUrl;

	@NotBlank
	@Column(nullable = false, length = 100)
	private String city;

	@NotBlank
	@Column(nullable = false, length = 100)
	private String state;

	@NotBlank
	@Column(name = "postal_code", nullable = false, length = 15)
	private String postalCode;

	@Column(nullable = false, length = 100)
	private String country;

	// Location
	@Column(precision = 10, scale = 7)
	private BigDecimal latitude;

	@Column(precision = 10, scale = 7)
	private BigDecimal longitude;

	// Profile
	@Column(name = "logo_url", length = 500)
	private String logoUrl;

	@Column(columnDefinition = "TEXT")
	private String description;

	// Delivery Configuration
	@Builder.Default
	@Column(name = "delivery_enabled", nullable = false)
	private Boolean deliveryEnabled = true;

	@Builder.Default
	@Column(name = "max_delivery_distance_km", nullable = false, precision = 6, scale = 2)
	private BigDecimal maxDeliveryDistanceKm = new BigDecimal("5.00");

	@Builder.Default
	@Column(name = "delivery_fee_per_km", nullable = false, precision = 10, scale = 2)
	private BigDecimal deliveryFeePerKm = new BigDecimal("10.00");

	@Builder.Default
	@Column(name = "minimum_order_amount", nullable = false, precision = 10, scale = 2)
	private BigDecimal minimumOrderAmount = BigDecimal.ZERO;

	@Builder.Default
	@Column(name = "free_delivery_enabled", nullable = false)
	private Boolean freeDeliveryEnabled = false;

	@Builder.Default
	@Column(name = "free_delivery_min_order_amount", nullable = false, precision = 10, scale = 2)
	private BigDecimal freeDeliveryMinOrderAmount = BigDecimal.ZERO;

	// Kitchen Status
	@Builder.Default
	@Column(name = "is_open", nullable = false)
	private Boolean isOpen = true;
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "owner_user_id", nullable = false)
	private User owner;

	@Builder.Default
	@Column(name = "admin_enabled", nullable = false)
	private Boolean adminEnabled = true;
	// Audit
	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt;

	@PrePersist
	protected void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		createdAt = now;
		updatedAt = now;

		if (country == null) {
			country = "India";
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
