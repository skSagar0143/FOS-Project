
package com.fos.in.security.config;

import java.util.Collection;
import java.util.Collections;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.authentication.BadCredentialsException;
import com.fos.in.modules.tenant.context.TenantContext;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;

@Configuration
public class JwtAuthenticationConverterConfig {

	@Bean
	public JwtAuthenticationConverter jwtAuthenticationConverter() {

		JwtAuthenticationConverter converter = new JwtAuthenticationConverter();

		converter.setJwtGrantedAuthoritiesConverter(
				jwt -> extractAuthorities(jwt));

		return converter;
	}

	private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {

		String tokenTenantId = jwt.getClaimAsString("tenantId");
		String currentTenantId = TenantContext.getTenantId();
		String role = jwt.getClaimAsString("role");
		if ("__platform__".equals(currentTenantId)) {
			if (!"SUPER_ADMIN".equals(role) || tokenTenantId == null || tokenTenantId.isBlank()) {
				throw new BadCredentialsException("Platform access requires a super administrator token");
			}
		} else if (currentTenantId == null || !currentTenantId.equals(tokenTenantId)) {
			throw new BadCredentialsException("Access token does not belong to this restaurant");
		}

		if (role == null || role.isBlank()) {
			return Collections.emptyList();
		}

		return Collections
				.singletonList(new SimpleGrantedAuthority("ROLE_" + role));
	}
}
