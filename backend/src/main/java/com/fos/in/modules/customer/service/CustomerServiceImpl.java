
package com.fos.in.modules.customer.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.admin.service.PlatformSettingsService;
import com.fos.in.modules.customer.dto.CustomerRegistrationRequest;
import com.fos.in.modules.customer.dto.CustomerResponse;
import com.fos.in.modules.customer.mapper.CustomerMapper;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CustomerServiceImpl implements CustomerService {

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final PlatformSettingsService platformSettingsService;
	private final CustomerMapper customerMapper;

	@Override
	public CustomerResponse registerCustomer(CustomerRegistrationRequest request) {

		if (!platformSettingsService.isCustomerRegistrationEnabled()) {
			throw new IllegalStateException("Customer registration is temporarily disabled");
		}

		String email = request.getEmail().trim().toLowerCase();
		String phone = request.getPhone().trim();

		if (userRepository.existsByEmail(email)) {
			throw new IllegalArgumentException("Email is already registered");
		}

		if (userRepository.existsByPhone(phone)) {
			throw new IllegalArgumentException("Phone number is already registered");
		}

		User user = new User();

		user.setFullName(request.getFullName().trim());
		user.setEmail(email);
		user.setPhone(phone);
		user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
		user.setRole(UserRole.CUSTOMER);
		user.setStatus(UserStatus.ACTIVE);
		user.setEmailVerified(false);
		user.setPhoneVerified(false);

		User savedUser = userRepository.save(user);

		log.info("Customer registered successfully with ID: {}", savedUser.getId());

		return customerMapper.toResponse(savedUser);
	}

	@Override
	@Transactional(readOnly = true)
	public CustomerResponse getCustomerProfile(Long customerId) {

		User customer = userRepository.findById(customerId).filter(user -> user.getRole() == UserRole.CUSTOMER)
				.orElseThrow(() -> new IllegalArgumentException("Customer not found"));

		return customerMapper.toResponse(customer);
	}
}
