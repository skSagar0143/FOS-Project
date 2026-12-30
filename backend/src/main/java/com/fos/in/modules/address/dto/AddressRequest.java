
package com.fos.in.modules.address.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AddressRequest {

	@NotBlank
	@Pattern(regexp = "HOME|WORK|OTHER")
	private String addressType;

	@NotBlank
	@Size(max = 100)
	private String fullName;

	@NotBlank
	@Pattern(regexp = "^[0-9]{10}$", message = "Phone number must contain exactly 10 digits")
	private String phone;

	@NotBlank
	@Size(max = 255)
	private String addressLine1;

	@Size(max = 255)
	private String addressLine2;

	@Size(max = 150)
	private String landmark;

	@NotBlank
	@Size(max = 100)
	private String city;

	@NotBlank
	@Size(max = 100)
	private String state;

	@NotBlank
	@Pattern(regexp = "^[0-9]{6}$", message = "Pincode must contain exactly 6 digits")
	private String pincode;

	private Boolean defaultAddress = false;

	@DecimalMin("-90.0")
	@DecimalMax("90.0")
	private BigDecimal latitude;

	@DecimalMin("-180.0")
	@DecimalMax("180.0")
	private BigDecimal longitude;
}
