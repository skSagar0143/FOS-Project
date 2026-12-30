
package com.fos.in.modules.address.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.address.dto.AddressRequest;
import com.fos.in.modules.address.dto.AddressResponse;
import com.fos.in.modules.address.entity.CustomerAddress;
import com.fos.in.modules.address.mapper.AddressMapper;
import com.fos.in.modules.address.repository.CustomerAddressRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AddressServiceImpl implements AddressService {

	private final CustomerAddressRepository addressRepository;
	private final UserRepository userRepository;
	private final AddressMapper addressMapper;

	@Override
	public AddressResponse createAddress(Long customerId, AddressRequest request) {

		User customer = getCustomer(customerId);

		boolean isFirstAddress = !addressRepository.existsByCustomerId(customerId);

		CustomerAddress address = addressMapper.toEntity(request);
		address.setCustomer(customer);

		boolean makeDefault = isFirstAddress || Boolean.TRUE.equals(request.getDefaultAddress());

		if (makeDefault) {
			clearDefaultAddress(customerId);
		}

		address.setDefaultAddress(makeDefault);

		CustomerAddress savedAddress = addressRepository.save(address);

		log.info("Address created for customer ID: {}", customerId);

		return addressMapper.toResponse(savedAddress);
	}

	@Override
	public AddressResponse updateAddress(Long customerId, Long addressId, AddressRequest request) {

		CustomerAddress address = getCustomerAddress(customerId, addressId);

		boolean makeDefault = Boolean.TRUE.equals(request.getDefaultAddress());

		if (makeDefault && !Boolean.TRUE.equals(address.getDefaultAddress())) {
			clearDefaultAddress(customerId);
			address.setDefaultAddress(true);
		}

		addressMapper.updateEntity(address, request);

		CustomerAddress updatedAddress = addressRepository.save(address);

		log.info("Address {} updated for customer {}", addressId, customerId);

		return addressMapper.toResponse(updatedAddress);
	}

	@Override
	@Transactional(readOnly = true)
	public AddressResponse getAddress(Long customerId, Long addressId) {

		CustomerAddress address = getCustomerAddress(customerId, addressId);

		return addressMapper.toResponse(address);
	}

	@Override
	@Transactional(readOnly = true)
	public List<AddressResponse> getAllAddresses(Long customerId) {

		getCustomer(customerId);

		return addressRepository.findAllByCustomerIdOrderByDefaultAddressDescCreatedAtDesc(customerId).stream()
				.map(addressMapper::toResponse).toList();
	}

	@Override
	public void deleteAddress(Long customerId, Long addressId) {

		CustomerAddress address = getCustomerAddress(customerId, addressId);

		boolean wasDefault = Boolean.TRUE.equals(address.getDefaultAddress());

		addressRepository.delete(address);

		if (wasDefault) {
			List<CustomerAddress> remainingAddresses = addressRepository
					.findAllByCustomerIdOrderByDefaultAddressDescCreatedAtDesc(customerId);

			if (!remainingAddresses.isEmpty()) {
				CustomerAddress newDefault = remainingAddresses.get(0);
				newDefault.setDefaultAddress(true);
				addressRepository.save(newDefault);
			}
		}

		log.info("Address {} deleted for customer {}", addressId, customerId);
	}

	@Override
	public AddressResponse setDefaultAddress(Long customerId, Long addressId) {

		CustomerAddress address = getCustomerAddress(customerId, addressId);

		clearDefaultAddress(customerId);

		address.setDefaultAddress(true);

		CustomerAddress updatedAddress = addressRepository.save(address);

		log.info("Default address changed for customer {}", customerId);

		return addressMapper.toResponse(updatedAddress);
	}

	private User getCustomer(Long customerId) {

		return userRepository.findById(customerId).filter(user -> user.getRole().name().equals("CUSTOMER"))
				.orElseThrow(() -> new IllegalArgumentException("Customer not found"));
	}

	private CustomerAddress getCustomerAddress(Long customerId, Long addressId) {

		return addressRepository.findByIdAndCustomerId(addressId, customerId)
				.orElseThrow(() -> new IllegalArgumentException("Address not found"));
	}

	private void clearDefaultAddress(Long customerId) {

		addressRepository.findByCustomerIdAndDefaultAddressTrue(customerId).ifPresent(address -> {
			address.setDefaultAddress(false);
			addressRepository.save(address);
		});
	}
}
