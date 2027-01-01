package com.fos.in.modules.tenant.filter;

import java.io.IOException;
import java.net.URI;
import java.util.Locale;
import java.util.Optional;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.entity.Tenant;
import com.fos.in.modules.tenant.repository.TenantRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@RequiredArgsConstructor
public class TenantResolutionFilter extends OncePerRequestFilter {

    public static final String TENANT_HEADER = "X-Tenant-ID";
    private static final String DEFAULT_LOCAL_TENANT = "ts-kitchen";
    private static final String LOCAL_SUFFIX = ".localhost";

    private final TenantRepository tenantRepository;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return "OPTIONS".equalsIgnoreCase(request.getMethod()) || !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        try {
            if (request.getRequestURI().startsWith("/api/platform/")) {
                TenantContext.setTenantId("__platform__");
                filterChain.doFilter(request, response);
                return;
            }

            String origin = request.getHeader("Origin");
            boolean browserRequest = origin != null && !origin.isBlank();
            String requestedTenant = request.getHeader(TENANT_HEADER);

            Optional<Tenant> resolved = resolveFromOrigin(request);
            if (resolved.isEmpty() && !browserRequest) {
                resolved = resolveFromHost(request);
            }

            // A browser's website origin is authoritative. Never fall back to a caller-
            // supplied tenant header when an Origin was present but did not resolve.
            if (resolved.isEmpty() && browserRequest) {
                response.sendError(HttpStatus.NOT_FOUND.value(),
                        "Restaurant website origin is not registered or active");
                return;
            }

            if (resolved.isPresent()) {
                if (requestedTenant != null && !requestedTenant.isBlank()
                        && !matchesTenant(resolved.get(), requestedTenant)) {
                    response.sendError(HttpStatus.NOT_FOUND.value(),
                            "Tenant header does not match the restaurant website");
                    return;
                }
            } else {
                // Native mobile apps do not send Origin. Their build-time tenant ID
                // is used and validated against the active tenant registry.
                resolved = resolveIdentifier(requestedTenant);
            }

            if (resolved.isEmpty()) {
                response.sendError(HttpStatus.NOT_FOUND.value(),
                        "Restaurant tenant could not be resolved or is inactive");
                return;
            }

            TenantContext.setTenantId(resolved.get().getId());
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }

    private Optional<Tenant> resolveFromOrigin(HttpServletRequest request) {
        String origin = request.getHeader("Origin");
        if (origin == null || origin.isBlank()) {
            return Optional.empty();
        }

        try {
            URI uri = URI.create(origin.trim());
            String host = uri.getHost();
            if (host == null) {
                return Optional.empty();
            }
            String normalizedHost = host.toLowerCase(Locale.ROOT);
            if (normalizedHost.endsWith(LOCAL_SUFFIX)) {
                String slug = normalizedHost.substring(0, normalizedHost.length() - LOCAL_SUFFIX.length());
                if (slug.isBlank() || slug.contains(".")) {
                    return Optional.empty();
                }
                return resolveIdentifier(slug);
            }
            if (normalizedHost.equals("localhost") || normalizedHost.equals("127.0.0.1")) {
                return tenantRepository.findByIdAndActiveTrue(DEFAULT_LOCAL_TENANT);
            }
            return tenantRepository.findByPrimaryDomainAndActiveTrue(normalizeOrigin(uri));
        } catch (IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    private Optional<Tenant> resolveFromHost(HttpServletRequest request) {
        String host = request.getServerName();
        if (host == null || host.isBlank()) {
            return Optional.empty();
        }
        String normalizedHost = host.trim().toLowerCase(Locale.ROOT);
        if (normalizedHost.endsWith(LOCAL_SUFFIX)) {
            String slug = normalizedHost.substring(0, normalizedHost.length() - LOCAL_SUFFIX.length());
            if (!slug.isBlank() && !slug.contains(".")) {
                return resolveIdentifier(slug);
            }
        }
        if (normalizedHost.equals("localhost") || normalizedHost.equals("127.0.0.1")) {
            return Optional.empty();
        }
        return tenantRepository.findByPrimaryDomainAndActiveTrue("https://" + normalizedHost)
                .or(() -> tenantRepository.findByPrimaryDomainAndActiveTrue("http://" + normalizedHost));
    }

    private Optional<Tenant> resolveIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return Optional.empty();
        }
        String normalized = identifier.trim().toLowerCase(Locale.ROOT);
        return tenantRepository.findByIdAndActiveTrue(normalized)
                .or(() -> tenantRepository.findBySlugAndActiveTrue(normalized));
    }

    private boolean matchesTenant(Tenant tenant, String identifier) {
        String normalized = identifier.trim().toLowerCase(Locale.ROOT);
        return tenant.getId().equalsIgnoreCase(normalized) || tenant.getSlug().equalsIgnoreCase(normalized);
    }

    private String normalizeOrigin(URI uri) {
        String scheme = uri.getScheme() == null ? "https" : uri.getScheme().toLowerCase(Locale.ROOT);
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        int port = uri.getPort();
        boolean defaultPort = ("https".equals(scheme) && port == 443) || ("http".equals(scheme) && port == 80);
        return scheme + "://" + host + (port < 0 || defaultPort ? "" : ":" + port);
    }
}
