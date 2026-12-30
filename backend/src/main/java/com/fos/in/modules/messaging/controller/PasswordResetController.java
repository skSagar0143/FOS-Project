package com.fos.in.modules.messaging.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.fos.in.modules.messaging.dto.ForgotPasswordRequest;
import com.fos.in.modules.messaging.dto.PasswordResetResponse;
import com.fos.in.modules.messaging.dto.ResetPasswordRequest;
import com.fos.in.modules.messaging.service.PasswordResetService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/password")
@RequiredArgsConstructor
public class PasswordResetController {

	private final PasswordResetService passwordResetService;

	@PostMapping("/forgot")
	public ResponseEntity<PasswordResetResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {

		return ResponseEntity.ok(passwordResetService.requestReset(request));
	}

	@PostMapping("/reset")
	public ResponseEntity<PasswordResetResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {

		return ResponseEntity.ok(passwordResetService.resetPassword(request));
	}
}
