
package com.fos.in.modules.user.service;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.user.config.AuthProperties;
import com.fos.in.modules.user.entity.RefreshToken;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.RefreshTokenRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class RefreshTokenServiceImpl implements RefreshTokenService {

	private static final int TOKEN_SIZE = 32;
	private final AuthProperties authProperties;
	private final RefreshTokenRepository refreshTokenRepository;

	private static final SecureRandom SECURE_RANDOM = new SecureRandom();

	@Override
	public String createRefreshToken(User user) {

		String rawToken = generateSecureToken();

		RefreshToken refreshToken = RefreshToken.builder().user(user)
				.tokenHash(hashToken(rawToken))
				.expiresAt(LocalDateTime.now()
						.plusDays(authProperties.getRefreshTokenExpiryDays()))
				.revoked(false).build();

		refreshTokenRepository.save(refreshToken);

		log.info("Refresh token created for user ID: {}", user.getId());

		return rawToken;
	}

	@Override
	@Transactional(readOnly = true)
	public User validateRefreshToken(String rawToken) {

		RefreshToken token = findValidToken(rawToken);

		return token.getUser();
	}

	@Override
	public String rotateRefreshToken(String rawToken) {

		RefreshToken oldToken = findValidToken(rawToken);

		oldToken.setRevoked(true);
		refreshTokenRepository.save(oldToken);

		return createRefreshToken(oldToken.getUser());
	}

	@Override
	public void revokeRefreshToken(String rawToken) {

		RefreshToken token = findValidToken(rawToken);

		token.setRevoked(true);
		refreshTokenRepository.save(token);

		log.info("Refresh token revoked for user ID: {}",
				token.getUser().getId());
	}

	@Override
	public void revokeAllUserTokens(User user) {

		refreshTokenRepository.deleteAllByUser(user);

		log.info("All refresh tokens deleted for user ID: {}", user.getId());
	}

	private RefreshToken findValidToken(String rawToken) {

		if (rawToken == null || rawToken.isBlank()) {
			throw new IllegalArgumentException("Refresh token is required");
		}

		String tokenHash = hashToken(rawToken);

		RefreshToken token = refreshTokenRepository.findByTokenHash(tokenHash)
				.orElseThrow(() -> new IllegalArgumentException(
						"Invalid refresh token"));

		if (Boolean.TRUE.equals(token.getRevoked())) {
			throw new IllegalArgumentException(
					"Refresh token has been revoked");
		}

		if (!token.getExpiresAt().isAfter(LocalDateTime.now())) {
			throw new IllegalArgumentException("Refresh token has expired");
		}

		return token;
	}

	private String generateSecureToken() {

		byte[] randomBytes = new byte[TOKEN_SIZE];

		SECURE_RANDOM.nextBytes(randomBytes);

		return Base64.getUrlEncoder().withoutPadding()
				.encodeToString(randomBytes);
	}

	private String hashToken(String rawToken) {

		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");

			byte[] hash = digest.digest(
					rawToken.getBytes(java.nio.charset.StandardCharsets.UTF_8));

			return HexFormat.of().formatHex(hash);

		} catch (java.security.NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 algorithm is unavailable",
					exception);
		}
	}
}
