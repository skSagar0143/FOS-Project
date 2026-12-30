
package com.fos.in.modules.address.service;

import java.util.List;

import com.fos.in.modules.address.dto.AddressRequest;
import com.fos.in.modules.address.dto.AddressResponse;

public interface AddressService {

	AddressResponse createAddress(Long customerId, AddressRequest request);

	AddressResponse updateAddress(Long customerId, Long addressId, AddressRequest request);

	AddressResponse getAddress(Long customerId, Long addressId);

	List<AddressResponse> getAllAddresses(Long customerId);

	void deleteAddress(Long customerId, Long addressId);

	AddressResponse setDefaultAddress(Long customerId, Long addressId);
}
