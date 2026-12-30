
package com.fos.in.security.config;

import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;

@Configuration
public class JwtConfig {

	@Value("${app.security.jwt.private-key-location}")
	private Resource privateKeyResource;

	@Value("${spring.security.oauth2.resourceserver.jwt.public-key-location}")
	private Resource publicKeyResource;

	@Bean
	public JwtEncoder jwtEncoder() throws Exception {

		RSAPrivateKey privateKey;

		RSAPublicKey publicKey;

		try (var privateInput = privateKeyResource.getInputStream();
				var publicInput = publicKeyResource.getInputStream()) {

			privateKey = RsaKeyConverters.pkcs8().convert(privateInput);

			publicKey = RsaKeyConverters.x509().convert(publicInput);
		}

		RSAKey rsaKey = new RSAKey.Builder(publicKey).privateKey(privateKey)
				.keyID("food-order-system-key").build();

		JWKSource<SecurityContext> jwkSource = new ImmutableJWKSet<>(
				new JWKSet(rsaKey));

		return new NimbusJwtEncoder(jwkSource);
	}
}
