
package com.fos.in.modules.address.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.address.dto.AddressRequest;
import com.fos.in.modules.address.dto.AddressResponse;
import com.fos.in.modules.address.service.AddressService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers/addresses")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class AddressController {

	private final AddressService addressService;

	@PostMapping
	public ResponseEntity<AddressResponse> createAddress(@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody AddressRequest request) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.status(HttpStatus.CREATED).body(addressService.createAddress(customerId, request));
	}

	@GetMapping
	public ResponseEntity<List<AddressResponse>> getAllAddresses(@AuthenticationPrincipal Jwt jwt) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(addressService.getAllAddresses(customerId));
	}

	@GetMapping("/{addressId}")
	public ResponseEntity<AddressResponse> getAddress(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(addressService.getAddress(customerId, addressId));
	}

	@PutMapping("/{addressId}")
	public ResponseEntity<AddressResponse> updateAddress(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId,
			@Valid @RequestBody AddressRequest request) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(addressService.updateAddress(customerId, addressId, request));
	}

	@DeleteMapping("/{addressId}")
	public ResponseEntity<Void> deleteAddress(@AuthenticationPrincipal Jwt jwt, @PathVariable Long addressId) {

		Long customerId = jwt.getClaim("userId");

		addressService.deleteAddress(customerId, addressId);

		return ResponseEntity.noContent().build();
	}

	@PatchMapping("/{addressId}/default")
	public ResponseEntity<AddressResponse> setDefaultAddress(@AuthenticationPrincipal Jwt jwt,
			@PathVariable Long addressId) {

		Long customerId = jwt.getClaim("userId");

		return ResponseEntity.ok(addressService.setDefaultAddress(customerId, addressId));
	}
}
