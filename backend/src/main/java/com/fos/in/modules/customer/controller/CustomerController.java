
package com.fos.in.modules.customer.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.customer.dto.CustomerRegistrationRequest;
import com.fos.in.modules.customer.dto.CustomerResponse;
import com.fos.in.modules.customer.service.CustomerService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

	private final CustomerService customerService;

	// Public customer registration
	@PostMapping("/register")
	public ResponseEntity<CustomerResponse> registerCustomer(@Valid @RequestBody CustomerRegistrationRequest request) {

		return ResponseEntity.status(HttpStatus.CREATED).body(customerService.registerCustomer(request));
	}

	// Logged-in customer can access only their own profile
	@PreAuthorize("hasRole('CUSTOMER')")
	@GetMapping("/profile")
	public ResponseEntity<CustomerResponse> getCustomerProfile(@AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(customerService.getCustomerProfile(customerId));
	}
}
