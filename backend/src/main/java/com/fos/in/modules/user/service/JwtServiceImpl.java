package com.fos.in.modules.user.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import com.fos.in.modules.user.config.AuthProperties;
import com.fos.in.modules.user.entity.User;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class JwtServiceImpl implements JwtService {

	private final AuthProperties authProperties;
	private final JwtEncoder jwtEncoder;

	@Override
	public String generateAccessToken(User user) {
		Instant now = Instant.now();
		Instant expiry = now.plus(authProperties.getAccessTokenExpirySeconds(), ChronoUnit.SECONDS);
		String subject = user.getEmail() != null && !user.getEmail().isBlank() ? user.getEmail() : user.getPhone();

		JwtClaimsSet claims = JwtClaimsSet.builder().issuer("food-order-system")
				.issuedAt(now).expiresAt(expiry).subject(subject)
				.claim("userId", user.getId()).claim("role", user.getRole().name())
				.claim("tenantId", com.fos.in.modules.tenant.context.TenantContext.getTenantId()).build();
		JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256).build();
		return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

	@Override
	public Long getAccessTokenExpirySeconds() {
		return (long) authProperties.getAccessTokenExpirySeconds();
	}
}
