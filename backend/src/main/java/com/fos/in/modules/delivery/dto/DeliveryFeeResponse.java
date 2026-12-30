package com.fos.in.modules.delivery.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryFeeResponse {

	private BigDecimal distanceKm;

	private BigDecimal deliveryFee;

	private boolean freeDeliveryApplied;
}