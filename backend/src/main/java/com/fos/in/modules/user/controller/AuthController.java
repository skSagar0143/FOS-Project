package com.fos.in.modules.user.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.user.dto.AuthResponse;
import com.fos.in.modules.user.dto.AuthStatusResponse;
import com.fos.in.modules.user.dto.LoginRequest;
import com.fos.in.modules.user.dto.RefreshTokenRequest;
import com.fos.in.modules.user.dto.RegistrationRequest;
import com.fos.in.modules.user.service.AuthService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

	private final AuthService authService;

	@PostMapping("/register")
	public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegistrationRequest request) {

		log.info("[CONTROLLER] AuthController.register() - START");

		AuthResponse response = authService.register(request);

		log.info("[CONTROLLER] AuthController.register() - END");

		return ResponseEntity.status(HttpStatus.CREATED).body(response);
	}

	@PostMapping("/login")
	public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {

		return ResponseEntity.ok(authService.login(request));
	}

	@PostMapping("/refresh")
	public ResponseEntity<AuthResponse> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {

		return ResponseEntity.ok(authService.refreshAccessToken(request.getRefreshToken()));
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(@Valid @RequestBody RefreshTokenRequest request) {

		authService.logout(request.getRefreshToken());

		return ResponseEntity.noContent().build();
	}

	@GetMapping("/me")
	public ResponseEntity<AuthStatusResponse> getCurrentUser(Authentication authentication) {

		AuthStatusResponse response = authService.getCurrentUser(authentication.getName());

		return ResponseEntity.ok(response);
	}

}
