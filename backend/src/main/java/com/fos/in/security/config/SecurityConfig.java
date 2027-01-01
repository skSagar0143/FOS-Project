package com.fos.in.security.config;

import java.net.URI;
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
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                        // Kitchen writes are protected by controller-level @PreAuthorize.
                        .requestMatchers(HttpMethod.GET, "/api/kitchen/**", "/api/kitchen").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/menu/categories/active").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/menu/items/available", "/api/menu/items/category/**").permitAll()
                        .requestMatchers("/api/webhooks/razorpay", "/api/webhooks/razorpay/**").permitAll()
                        .requestMatchers("/api/auth/password/forgot", "/api/auth/password/reset").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/customers/register").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/refresh",
                                "/api/auth/logout").permitAll()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));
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
            if (origin == null || origin.isBlank()) return null;

            boolean allowed = "http://localhost:3000".equals(origin)
                    || "https://localhost:3000".equals(origin)
                    || isRegisteredRestaurantOrigin(origin, tenantRepository);

            CorsConfiguration configuration = new CorsConfiguration();
            configuration.setAllowedOrigins(allowed ? List.of(origin) : List.of());
            configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
            configuration.setAllowedHeaders(List.of("*"));
            configuration.setAllowCredentials(true);
            configuration.setMaxAge(3600L);
            return configuration;
        };
    }

    /**
     * CORS preflight requests intentionally bypass tenant context resolution, so
     * validate local subdomains/custom domains directly against the tenant registry.
     */
    private boolean isRegisteredRestaurantOrigin(String origin, TenantRepository tenantRepository) {
        try {
            URI uri = URI.create(origin);
            String host = uri.getHost();
            if (host == null || uri.getUserInfo() != null || uri.getPath() != null && !uri.getPath().isBlank()) {
                return false;
            }
            String normalizedHost = host.toLowerCase();
            if (normalizedHost.endsWith(".localhost") && uri.getPort() == 3000
                    && ("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))) {
                String slug = normalizedHost.substring(0, normalizedHost.length() - ".localhost".length());
                return !slug.isBlank() && !slug.contains(".")
                        && (tenantRepository.findByIdAndActiveTrue(slug).isPresent()
                                || tenantRepository.findBySlugAndActiveTrue(slug).isPresent());
            }
            return tenantRepository.findByPrimaryDomainAndActiveTrue(origin).isPresent();
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
