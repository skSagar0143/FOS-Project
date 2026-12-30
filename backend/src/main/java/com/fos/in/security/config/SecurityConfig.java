
package com.fos.in.security.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.repository.TenantRepository;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http,
			JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {

		http.csrf(AbstractHttpConfigurer::disable)

				.cors(Customizer.withDefaults())

				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

				.authorizeHttpRequests(auth -> auth

						// Allow CORS preflight requests
						.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

						// Swagger
						.requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()

						// Actuator
						.requestMatchers("/actuator/health", "/actuator/info").permitAll()

						// Temporary public Kitchen APIs
						.requestMatchers(HttpMethod.POST, "/api/kitchen").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/kitchen/**").permitAll()
						.requestMatchers(HttpMethod.PUT, "/api/kitchen/**").permitAll()
						.requestMatchers(HttpMethod.DELETE, "/api/kitchen/**").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/kitchen").permitAll()

						// Public menu APIs
						.requestMatchers(HttpMethod.GET, "/api/menu/categories/active").permitAll()

						.requestMatchers(HttpMethod.GET, "/api/menu/items/available", "/api/menu/items/category/**")
						.permitAll()

						// Razorpay webhook
						.requestMatchers("/api/webhooks/razorpay", "/api/webhooks/razorpay/**").permitAll()

						// Public password APIs
						.requestMatchers("/api/auth/password/forgot", "/api/auth/password/reset").permitAll()

						// Public registration
						.requestMatchers(HttpMethod.POST, "/api/customers/register").permitAll()

						.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/refresh",
								"/api/auth/logout")
						.permitAll()

						// Everything else requires authentication
						.anyRequest().authenticated())

				.oauth2ResourceServer(
						oauth2 -> oauth2.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));

		return http.build();
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder(12);
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource(TenantRepository tenantRepository) {
		return request -> {
			String origin = request.getHeader("Origin");
			if (origin == null || origin.isBlank()) {
				return null;
			}

			boolean allowed = "http://localhost:3000".equals(origin);
			String currentTenantId = TenantContext.getTenantId();

			if (!allowed && currentTenantId != null && !"__platform__".equals(currentTenantId)) {
				allowed = tenantRepository.findByIdAndActiveTrue(currentTenantId)
						.map(tenant -> origin.equals(tenant.getPrimaryDomain()))
						.orElse(false);
			} else if (!allowed) {
				String previousTenantId = currentTenantId;
				TenantContext.setTenantId("__platform__");
				try {
					allowed = tenantRepository.findByPrimaryDomainAndActiveTrue(origin).isPresent();
				} finally {
					if (previousTenantId == null) {
						TenantContext.clear();
					} else {
						TenantContext.setTenantId(previousTenantId);
					}
				}
			}

			CorsConfiguration configuration = new CorsConfiguration();
			configuration.setAllowedOrigins(allowed ? List.of(origin) : List.of());
			configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
			configuration.setAllowedHeaders(List.of("*"));
			configuration.setAllowCredentials(true);
			configuration.setMaxAge(3600L);
			return configuration;
		};
	}
}
