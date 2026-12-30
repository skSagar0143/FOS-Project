package com.fos.in.modules.delivery.service;

import java.math.BigDecimal;

public interface DistanceCalculationService {

	double calculateDistanceKm(BigDecimal sourceLatitude, BigDecimal sourceLongitude, BigDecimal destinationLatitude,
			BigDecimal destinationLongitude);
}