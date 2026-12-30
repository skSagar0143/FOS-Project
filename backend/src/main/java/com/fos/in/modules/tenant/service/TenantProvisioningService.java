package com.fos.in.modules.tenant.service;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fos.in.modules.tenant.dto.TenantCreateRequest;
import com.fos.in.modules.tenant.dto.TenantResponse;
import com.fos.in.modules.tenant.entity.Tenant;
import com.fos.in.modules.tenant.repository.TenantRepository;
import lombok.RequiredArgsConstructor;
@Service
@RequiredArgsConstructor
public class TenantProvisioningService {
    private final TenantRepository tenantRepository;
    @Transactional
    public TenantResponse create(TenantCreateRequest request) {
        String tenantId = request.getSlug().trim().toLowerCase();
        if (tenantRepository.existsById(tenantId) || tenantRepository.existsBySlug(tenantId)) {
            throw new IllegalArgumentException("Restaurant slug is already registered");
        }
        Tenant tenant = new Tenant();
        tenant.setId(tenantId);
        tenant.setSlug(tenantId);
        tenant.setDisplayName(request.getDisplayName().trim());
        tenant.setAppName(request.getAppName() == null || request.getAppName().isBlank()
                ? request.getDisplayName().trim() : request.getAppName().trim());
        tenant.setPrimaryDomain(request.getPrimaryDomain());
        tenant.setLogoUrl(request.getLogoUrl());
        tenant.setActive(true);
        return toResponse(tenantRepository.save(tenant));
    }
    @Transactional(readOnly = true)
    public List<TenantResponse> findAll() {
        return tenantRepository.findAll().stream().map(this::toResponse).toList();
    }
    private TenantResponse toResponse(Tenant tenant) {
        return TenantResponse.builder().tenantId(tenant.getId()).slug(tenant.getSlug())
                .displayName(tenant.getDisplayName()).appName(tenant.getAppName())
                .primaryDomain(tenant.getPrimaryDomain()).logoUrl(tenant.getLogoUrl())
                .active(tenant.isActive()).build();
    }
}
