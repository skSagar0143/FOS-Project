package com.fos.in.modules.tenant.filter;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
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
            if (requestedTenant == null || requestedTenant.isBlank()) {
                response.sendError(HttpStatus.BAD_REQUEST.value(), "X-Tenant-ID header is required");
                return;
            }

            String tenantIdentifier = requestedTenant.trim();
            TenantContext.setTenantId(tenantIdentifier);
            Tenant tenant = tenantRepository.findByIdAndActiveTrue(tenantIdentifier)
                    .or(() -> tenantRepository.findBySlugAndActiveTrue(tenantIdentifier))
                    .orElse(null);

            if (tenant == null) {
                response.sendError(HttpStatus.NOT_FOUND.value(), "Restaurant tenant was not found or is inactive");
                return;
            }

            TenantContext.setTenantId(tenant.getId());
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
