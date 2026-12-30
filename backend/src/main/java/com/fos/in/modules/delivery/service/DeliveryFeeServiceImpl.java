
package com.fos.in.modules.delivery.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;

import com.fos.in.modules.address.entity.CustomerAddress;
import com.fos.in.modules.delivery.dto.DeliveryFeeResponse;
import com.fos.in.modules.kitchen.entity.Kitchen;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DeliveryFeeServiceImpl implements DeliveryFeeService {

	private final DistanceCalculationService distanceCalculationService;

	@Override
	public DeliveryFeeResponse calculateDeliveryFee(Kitchen kitchen, CustomerAddress customerAddress,
			BigDecimal orderSubtotal) {

		if (!Boolean.TRUE.equals(kitchen.getDeliveryEnabled())) {
			throw new IllegalArgumentException("Kitchen delivery is currently disabled");
		}

		if (orderSubtotal == null || orderSubtotal.compareTo(BigDecimal.ZERO) <= 0) {
			throw new IllegalArgumentException("Invalid order subtotal");
		}

		if (kitchen.getMinimumOrderAmount() == null) {
			throw new IllegalStateException("Minimum order amount is not configured");
		}

		if (orderSubtotal.compareTo(kitchen.getMinimumOrderAmount()) < 0) {
			throw new IllegalArgumentException("Minimum order amount is " + kitchen.getMinimumOrderAmount());
		}

		BigDecimal sourceLatitude = kitchen.getLatitude();
		BigDecimal sourceLongitude = kitchen.getLongitude();

		BigDecimal destinationLatitude = customerAddress.getLatitude();
		BigDecimal destinationLongitude = customerAddress.getLongitude();

		validateCoordinates(sourceLatitude, sourceLongitude, "Kitchen");
		validateCoordinates(destinationLatitude, destinationLongitude, "Customer");

		BigDecimal maximumDistance = kitchen.getMaxDeliveryDistanceKm();

		if (maximumDistance == null || maximumDistance.compareTo(BigDecimal.ZERO) <= 0) {
			throw new IllegalStateException("Maximum delivery distance is not configured");
		}

		double calculatedDistance = distanceCalculationService.calculateDistanceKm(sourceLatitude, sourceLongitude,
				destinationLatitude, destinationLongitude);

		BigDecimal distanceKm = BigDecimal.valueOf(calculatedDistance).setScale(2, RoundingMode.HALF_UP);

		if (BigDecimal.valueOf(calculatedDistance).compareTo(maximumDistance) > 0) {
			throw new IllegalArgumentException(
					"Delivery is not available at your location. Maximum delivery distance is " + maximumDistance
							+ " km");
		}

		boolean freeDeliveryApplied = Boolean.TRUE.equals(kitchen.getFreeDeliveryEnabled())
				&& kitchen.getFreeDeliveryMinOrderAmount() != null
				&& orderSubtotal.compareTo(kitchen.getFreeDeliveryMinOrderAmount()) >= 0;

		BigDecimal deliveryFee = BigDecimal.ZERO;

		if (!freeDeliveryApplied) {

			BigDecimal feePerKm = kitchen.getDeliveryFeePerKm();

			if (feePerKm == null || feePerKm.compareTo(BigDecimal.ZERO) < 0) {
				throw new IllegalStateException("Delivery fee per km is not configured correctly");
			}

			deliveryFee = BigDecimal.valueOf(calculatedDistance).multiply(feePerKm).setScale(2, RoundingMode.HALF_UP);
		}

		return DeliveryFeeResponse.builder().distanceKm(distanceKm).deliveryFee(deliveryFee)
				.freeDeliveryApplied(freeDeliveryApplied).build();
	}

	private void validateCoordinates(BigDecimal latitude, BigDecimal longitude, String locationName) {

		if (latitude == null || longitude == null) {
			throw new IllegalArgumentException(locationName + " location coordinates are missing");
		}

		if (latitude.compareTo(BigDecimal.valueOf(-90)) < 0 || latitude.compareTo(BigDecimal.valueOf(90)) > 0) {
			throw new IllegalArgumentException("Invalid latitude for " + locationName);
		}

		if (longitude.compareTo(BigDecimal.valueOf(-180)) < 0 || longitude.compareTo(BigDecimal.valueOf(180)) > 0) {
			throw new IllegalArgumentException("Invalid longitude for " + locationName);
		}
	}
}
