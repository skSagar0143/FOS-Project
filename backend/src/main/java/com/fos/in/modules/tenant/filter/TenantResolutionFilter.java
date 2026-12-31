package com.fos.in.modules.tenant.filter;

import java.io.IOException;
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

            String requestedTenant = null;
            String requestPath = request.getRequestURI();
            String webhookPrefix = "/api/webhooks/razorpay/";
            if (requestPath.startsWith(webhookPrefix)) {
                requestedTenant = requestPath.substring(webhookPrefix.length()).split("/")[0];
            }
            if (requestedTenant == null || requestedTenant.isBlank()) {
                requestedTenant = request.getHeader(TENANT_HEADER);
            }

            Optional<Tenant> tenant = resolveTenant(request, requestedTenant);
            if (tenant.isEmpty()) {
                response.sendError(HttpStatus.NOT_FOUND.value(),
                        "Restaurant tenant could not be resolved or is inactive");
                return;
            }

            TenantContext.setTenantId(tenant.get().getId());
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }

    private Optional<Tenant> resolveTenant(HttpServletRequest request, String requestedTenant) {
        if (requestedTenant != null && !requestedTenant.isBlank()) {
            String identifier = requestedTenant.trim();
            TenantContext.setTenantId(identifier);
            return tenantRepository.findByIdAndActiveTrue(identifier)
                    .or(() -> tenantRepository.findBySlugAndActiveTrue(identifier));
        }

        String origin = request.getHeader("Origin");
        if (origin != null && !origin.isBlank()) {
            String normalizedOrigin = origin.trim().toLowerCase(Locale.ROOT);
            Optional<Tenant> byOrigin = tenantRepository.findByPrimaryDomainAndActiveTrue(normalizedOrigin);
            if (byOrigin.isPresent()) {
                return byOrigin;
            }
            if (isLocalOrigin(normalizedOrigin)) {
                return tenantRepository.findByIdAndActiveTrue(DEFAULT_LOCAL_TENANT);
            }
            return Optional.empty();
        }

        String host = request.getServerName();
        if (host != null && (host.equalsIgnoreCase("localhost") || host.equals("127.0.0.1"))) {
            return tenantRepository.findByIdAndActiveTrue(DEFAULT_LOCAL_TENANT);
        }
        if (host == null || host.isBlank()) {
            return Optional.empty();
        }
        String normalizedHost = host.trim().toLowerCase(Locale.ROOT);
        return tenantRepository.findByPrimaryDomainAndActiveTrue("https://" + normalizedHost)
                .or(() -> tenantRepository.findByPrimaryDomainAndActiveTrue("http://" + normalizedHost));
    }

    private boolean isLocalOrigin(String origin) {
        return origin.startsWith("http://localhost:")
                || origin.startsWith("https://localhost:")
                || origin.startsWith("http://127.0.0.1:")
                || origin.startsWith("https://127.0.0.1:");
    }
}
