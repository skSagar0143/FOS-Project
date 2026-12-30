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
        return "OPTIONS".equalsIgnoreCase(request.getMethod())
                || !path.startsWith("/api/")
                || path.startsWith("/api/platform/")
                || path.startsWith("/api/tenants/platform/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String requestedTenant = request.getHeader(TENANT_HEADER);
        if (requestedTenant == null || requestedTenant.isBlank()) {
            response.sendError(HttpStatus.BAD_REQUEST.value(), "X-Tenant-ID header is required");
            return;
        }

        try {
            Tenant tenant = tenantRepository.findByIdAndActiveTrue(requestedTenant.trim())
                    .or(() -> tenantRepository.findBySlugAndActiveTrue(requestedTenant.trim()))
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
