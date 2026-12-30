
package com.fos.in.modules.address.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AddressResponse {

	private Long id;
	private String addressType;
	private String fullName;
	private String phone;
	private String addressLine1;
	private String addressLine2;
	private String landmark;
	private String city;
	private String state;
	private String pincode;
	private Boolean defaultAddress;
	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;
	private BigDecimal latitude;
	private BigDecimal longitude;
}
