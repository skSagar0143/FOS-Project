package com.fos.in.modules.messaging.service;

import java.util.List;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.dto.ForgotPasswordRequest;
import com.fos.in.modules.messaging.dto.PasswordResetResponse;
import com.fos.in.modules.messaging.dto.ResetPasswordRequest;
import com.fos.in.modules.messaging.enums.OtpPurpose;
import com.fos.in.modules.user.entity.RefreshToken;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.RefreshTokenRepository;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class PasswordResetServiceImpl implements PasswordResetService {

	private static final String REQUEST_MESSAGE = "If the account exists, password reset instructions have been sent.";

	private final UserRepository userRepository;
	private final OtpService otpService;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenRepository refreshTokenRepository;

	@Override
	public PasswordResetResponse requestReset(ForgotPasswordRequest request) {
		findByIdentifier(request.getIdentifier()).ifPresent(user -> {
			try {
				otpService.sendOtp(user.getId(), OtpPurpose.PASSWORD_RESET);
			} catch (RuntimeException exception) {
				log.warn("Password reset OTP delivery failed for userId={}", user.getId());
			}
		});
		return new PasswordResetResponse(REQUEST_MESSAGE);
	}

	@Override
	@Transactional(noRollbackFor = { IllegalArgumentException.class, IllegalStateException.class })
	public PasswordResetResponse resetPassword(ResetPasswordRequest request) {
		if (!request.getNewPassword().equals(request.getConfirmPassword())) {
			throw new IllegalArgumentException("Passwords do not match");
		}
		User user = findByIdentifier(request.getIdentifier())
				.orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset OTP"));
		otpService.verifyOtp(user.getId(), OtpPurpose.PASSWORD_RESET, request.getOtp());
		user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
		userRepository.save(user);
		revokeAllRefreshTokens(user);
		log.info("Password reset completed for userId={}", user.getId());
		return new PasswordResetResponse("Password reset successfully. Please log in again.");
	}

	private Optional<User> findByIdentifier(String identifier) {
		if (identifier == null || identifier.isBlank()) return Optional.empty();
		String value = identifier.trim();
		if (value.contains("@")) return userRepository.findByEmail(value.toLowerCase());
		return userRepository.findByPhone(value);
	}

	private void revokeAllRefreshTokens(User user) {
		List<RefreshToken> refreshTokens = refreshTokenRepository.findAllByUserAndRevokedFalse(user);
		for (RefreshToken refreshToken : refreshTokens) refreshToken.setRevoked(true);
		refreshTokenRepository.saveAll(refreshTokens);
		log.info("Revoked {} refresh tokens for userId={}", refreshTokens.size(), user.getId());
	}
}
