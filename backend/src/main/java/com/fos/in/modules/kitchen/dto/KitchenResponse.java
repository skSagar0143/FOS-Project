
package com.fos.in.modules.kitchen.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KitchenResponse {

	private Long id;

	private String kitchenName;
	private String ownerName;
	private String email;
	private String phone;
	private String alternatePhone;

	private String addressLine1;
	private String addressLine2;
	private String landmark;
	private String city;
	private String state;
	private String postalCode;
	private String country;

	private BigDecimal latitude;
	private BigDecimal longitude;

	private String logoUrl;
	private String description;

	private String fssaiLicenseNumber;
	private String fssaiLicenseDocumentUrl;

	private Boolean deliveryEnabled;
	private BigDecimal maxDeliveryDistanceKm;
	private BigDecimal deliveryFeePerKm;
	private BigDecimal minimumOrderAmount;
	private Boolean freeDeliveryEnabled;
	private BigDecimal freeDeliveryMinOrderAmount;
	private Boolean adminEnabled;
	private Boolean isOpen;

	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
}
