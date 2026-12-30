
package com.fos.in.modules.messaging.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.messaging.enums.OtpPurpose;
import com.fos.in.modules.messaging.service.OtpService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/otp")
@RequiredArgsConstructor
public class OtpController {

	private final OtpService otpService;

	@PostMapping("/send")
	public ResponseEntity<String> sendOtp(@AuthenticationPrincipal Jwt jwt, @RequestParam OtpPurpose purpose) {

		Long userId = jwt.getClaim("userId");
		if (purpose != OtpPurpose.EMAIL_VERIFICATION) {
			throw new IllegalArgumentException("Only email verification OTP is currently supported");
		}
		otpService.sendOtp(userId, purpose);

		return ResponseEntity.ok("OTP sent successfully");
	}

	@PostMapping("/verify")
	public ResponseEntity<String> verifyOtp(@AuthenticationPrincipal Jwt jwt, @RequestParam OtpPurpose purpose,
			@RequestParam String otp) {

		Long userId = jwt.getClaim("userId");
		if (purpose != OtpPurpose.EMAIL_VERIFICATION) {
			throw new IllegalArgumentException("Only email verification OTP is currently supported");
		}
		otpService.verifyOtp(userId, purpose, otp);

		return ResponseEntity.ok("OTP verified successfully");
	}
}
