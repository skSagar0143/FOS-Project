
package com.fos.in.modules.kitchen.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.kitchen.dto.KitchenRequest;
import com.fos.in.modules.kitchen.dto.KitchenResponse;
import com.fos.in.modules.kitchen.entity.Kitchen;

@Component
public class KitchenMapper {

	public Kitchen toEntity(KitchenRequest request) {

		return Kitchen.builder().kitchenName(request.getKitchenName()).ownerName(request.getOwnerName())
				.email(request.getEmail()).phone(request.getPhone()).alternatePhone(request.getAlternatePhone())
				.addressLine1(request.getAddressLine1()).addressLine2(request.getAddressLine2())
				.landmark(request.getLandmark()).city(request.getCity()).state(request.getState())
				.postalCode(request.getPostalCode()).country(request.getCountry()).latitude(request.getLatitude())
				.longitude(request.getLongitude()).logoUrl(request.getLogoUrl()).description(request.getDescription())
				.fssaiLicenseNumber(request.getFssaiLicenseNumber())
				.deliveryEnabled(request.getDeliveryEnabled()).maxDeliveryDistanceKm(request.getMaxDeliveryDistanceKm())
				.deliveryFeePerKm(request.getDeliveryFeePerKm()).minimumOrderAmount(request.getMinimumOrderAmount())
				.freeDeliveryEnabled(request.getFreeDeliveryEnabled())
				.freeDeliveryMinOrderAmount(request.getFreeDeliveryMinOrderAmount()).build();
	}

	public void updateEntity(Kitchen kitchen, KitchenRequest request) {

		kitchen.setKitchenName(request.getKitchenName());
		kitchen.setOwnerName(request.getOwnerName());
		kitchen.setEmail(request.getEmail());
		kitchen.setPhone(request.getPhone());
		kitchen.setAlternatePhone(request.getAlternatePhone());

		kitchen.setAddressLine1(request.getAddressLine1());
		kitchen.setAddressLine2(request.getAddressLine2());
		kitchen.setLandmark(request.getLandmark());
		kitchen.setCity(request.getCity());
		kitchen.setState(request.getState());
		kitchen.setPostalCode(request.getPostalCode());
		kitchen.setCountry(request.getCountry());

		kitchen.setLatitude(request.getLatitude());
		kitchen.setLongitude(request.getLongitude());

		if (request.getLogoUrl() != null) {
			kitchen.setLogoUrl(request.getLogoUrl());
		}

		kitchen.setDescription(request.getDescription());
		kitchen.setFssaiLicenseNumber(request.getFssaiLicenseNumber());

		kitchen.setDeliveryEnabled(request.getDeliveryEnabled());
		kitchen.setMaxDeliveryDistanceKm(request.getMaxDeliveryDistanceKm());
		kitchen.setDeliveryFeePerKm(request.getDeliveryFeePerKm());
		kitchen.setMinimumOrderAmount(request.getMinimumOrderAmount());
		kitchen.setFreeDeliveryEnabled(request.getFreeDeliveryEnabled());
		kitchen.setFreeDeliveryMinOrderAmount(request.getFreeDeliveryMinOrderAmount());
	}

	public KitchenResponse toResponse(Kitchen kitchen) {

		return buildResponse(kitchen, true);
	}

	public KitchenResponse toPublicResponse(Kitchen kitchen) {

		return buildResponse(kitchen, false);
	}

	private KitchenResponse buildResponse(Kitchen kitchen, boolean includePrivateData) {

		return KitchenResponse.builder().id(kitchen.getId()).kitchenName(kitchen.getKitchenName())
				.ownerName(kitchen.getOwnerName()).email(kitchen.getEmail()).phone(kitchen.getPhone())
				.alternatePhone(kitchen.getAlternatePhone()).addressLine1(kitchen.getAddressLine1())
				.addressLine2(kitchen.getAddressLine2()).landmark(kitchen.getLandmark()).city(kitchen.getCity())
				.state(kitchen.getState()).postalCode(kitchen.getPostalCode()).country(kitchen.getCountry())
				.latitude(kitchen.getLatitude()).longitude(kitchen.getLongitude()).logoUrl(kitchen.getLogoUrl())
				.description(kitchen.getDescription()).fssaiLicenseNumber(kitchen.getFssaiLicenseNumber())
				.fssaiLicenseDocumentUrl(includePrivateData ? kitchen.getFssaiLicenseDocumentUrl() : null)
				.deliveryEnabled(kitchen.getDeliveryEnabled()).maxDeliveryDistanceKm(kitchen.getMaxDeliveryDistanceKm())
				.deliveryFeePerKm(kitchen.getDeliveryFeePerKm()).minimumOrderAmount(kitchen.getMinimumOrderAmount())
				.freeDeliveryEnabled(kitchen.getFreeDeliveryEnabled())
				.freeDeliveryMinOrderAmount(kitchen.getFreeDeliveryMinOrderAmount()).isOpen(kitchen.getIsOpen())
				.adminEnabled(kitchen.getAdminEnabled()).createdAt(kitchen.getCreatedAt())
				.updatedAt(kitchen.getUpdatedAt()).build();
	}
}
