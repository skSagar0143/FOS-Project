
package com.fos.in.modules.kitchen.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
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
public class KitchenRequest {

	@NotBlank
	@Size(max = 150)
	private String kitchenName;

	@NotBlank
	@Size(max = 150)
	private String ownerName;

	@NotNull(message = "Please select a kitchen owner")
	@Positive(message = "Invalid kitchen owner ID")
	private Long ownerUserId;
	
	@NotBlank
	@Email
	@Size(max = 150)
	private String email;

	@NotBlank
	@Size(max = 20)
	private String phone;

	@Size(max = 20)
	private String alternatePhone;

	@NotBlank
	private String addressLine1;

	private String addressLine2;
	private String landmark;

	@NotBlank
	private String city;

	@NotBlank
	private String state;

	@NotBlank
	@Size(max = 15)
	private String postalCode;

	@NotBlank
	private String country;

	private String logoUrl;
	private String description;

	@Size(max = 50)
	private String fssaiLicenseNumber;

	@DecimalMin("-90.0")
	@DecimalMax("90.0")
	private BigDecimal latitude;

	@DecimalMin("-180.0")
	@DecimalMax("180.0")
	private BigDecimal longitude;

	private Boolean deliveryEnabled;

	@NotNull
	@DecimalMin("0.1")
	private BigDecimal maxDeliveryDistanceKm;

	@NotNull
	@DecimalMin("0.0")
	private BigDecimal deliveryFeePerKm;

	@NotNull
	@DecimalMin("0.0")
	private BigDecimal minimumOrderAmount;

	private Boolean freeDeliveryEnabled;

	@DecimalMin("0.0")
	private BigDecimal freeDeliveryMinOrderAmount;
}
