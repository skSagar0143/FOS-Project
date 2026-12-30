
package com.fos.in.modules.address.mapper;

import org.springframework.stereotype.Component;

import com.fos.in.modules.address.dto.AddressRequest;
import com.fos.in.modules.address.dto.AddressResponse;
import com.fos.in.modules.address.entity.CustomerAddress;

@Component
public class AddressMapper {

	public CustomerAddress toEntity(AddressRequest request) {

		CustomerAddress address = new CustomerAddress();

		address.setAddressType(request.getAddressType());
		address.setFullName(request.getFullName());
		address.setPhone(request.getPhone());
		address.setAddressLine1(request.getAddressLine1());
		address.setAddressLine2(request.getAddressLine2());
		address.setLandmark(request.getLandmark());
		address.setCity(request.getCity());
		address.setState(request.getState());
		address.setPincode(request.getPincode());

		address.setLatitude(request.getLatitude());
		address.setLongitude(request.getLongitude());

		return address;
	}

	public void updateEntity(CustomerAddress address, AddressRequest request) {

		address.setAddressType(request.getAddressType());
		address.setFullName(request.getFullName());
		address.setPhone(request.getPhone());
		address.setAddressLine1(request.getAddressLine1());
		address.setAddressLine2(request.getAddressLine2());
		address.setLandmark(request.getLandmark());
		address.setCity(request.getCity());
		address.setState(request.getState());
		address.setPincode(request.getPincode());

		address.setLatitude(request.getLatitude());
		address.setLongitude(request.getLongitude());
	}

	public AddressResponse toResponse(CustomerAddress address) {

		return AddressResponse.builder().id(address.getId()).addressType(address.getAddressType())
				.fullName(address.getFullName()).phone(address.getPhone()).addressLine1(address.getAddressLine1())
				.addressLine2(address.getAddressLine2()).landmark(address.getLandmark()).city(address.getCity())
				.state(address.getState()).pincode(address.getPincode()).latitude(address.getLatitude())
				.longitude(address.getLongitude()).defaultAddress(address.getDefaultAddress())
				.createdAt(address.getCreatedAt()).updatedAt(address.getUpdatedAt()).build();
	}
}
