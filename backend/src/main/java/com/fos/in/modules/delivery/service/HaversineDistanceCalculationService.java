package com.fos.in.modules.delivery.service;

import java.math.BigDecimal;

import org.springframework.stereotype.Service;

@Service
public class HaversineDistanceCalculationService implements DistanceCalculationService {

	private static final double EARTH_RADIUS_KM = 6371.0;

	@Override
	public double calculateDistanceKm(BigDecimal sourceLatitude, BigDecimal sourceLongitude,
			BigDecimal destinationLatitude, BigDecimal destinationLongitude) {

		if (sourceLatitude == null || sourceLongitude == null || destinationLatitude == null
				|| destinationLongitude == null) {

			throw new IllegalArgumentException("All latitude and longitude values are required");
		}

		double lat1 = Math.toRadians(sourceLatitude.doubleValue());
		double lon1 = Math.toRadians(sourceLongitude.doubleValue());

		double lat2 = Math.toRadians(destinationLatitude.doubleValue());
		double lon2 = Math.toRadians(destinationLongitude.doubleValue());

		double latitudeDifference = lat2 - lat1;
		double longitudeDifference = lon2 - lon1;

		double a = Math.sin(latitudeDifference / 2) * Math.sin(latitudeDifference / 2) + Math.cos(lat1) * Math.cos(lat2)
				* Math.sin(longitudeDifference / 2) * Math.sin(longitudeDifference / 2);

		double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

		return EARTH_RADIUS_KM * c;
	}
}