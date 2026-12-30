package com.fos.in.modules.delivery.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryLocationUpdateRequest {

	@NotNull
	@DecimalMin(value = "-90.0")
	@DecimalMax(value = "90.0")
	private BigDecimal latitude;

	@NotNull
	@DecimalMin(value = "-180.0")
	@DecimalMax(value = "180.0")
	private BigDecimal longitude;
}
