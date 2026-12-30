package com.fos.in.modules.tenant.config;

import org.hibernate.context.spi.CurrentTenantIdentifierResolver;
import org.springframework.stereotype.Component;

import com.fos.in.modules.tenant.context.TenantContext;

@Component
public class TenantIdentifierResolver implements CurrentTenantIdentifierResolver<String> {

    @Override
    public String resolveCurrentTenantIdentifier() {
        String tenantId = TenantContext.getTenantId();
        // Repository metadata initialization may ask Hibernate for a session before a request exists.
        // A reserved tenant prevents those operations from ever seeing a real restaurant's rows.
        return tenantId == null || tenantId.isBlank() ? "__no_tenant__" : tenantId;
    }

    @Override
    public boolean validateExistingCurrentSessions() {
        return true;
    }
}
