package com.fos.in.modules.tenant.service;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Locale;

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
        String tenantId = request.getSlug().trim().toLowerCase(Locale.ROOT);
        if (tenantRepository.existsById(tenantId) || tenantRepository.existsBySlug(tenantId)) {
            throw new IllegalArgumentException("Restaurant slug is already registered");
        }
        Tenant tenant = new Tenant();
        tenant.setId(tenantId);
        tenant.setSlug(tenantId);
        tenant.setDisplayName(request.getDisplayName().trim());
        tenant.setAppName(request.getAppName() == null || request.getAppName().isBlank()
                ? request.getDisplayName().trim() : request.getAppName().trim());
        tenant.setPrimaryDomain(normalizePrimaryDomain(request.getPrimaryDomain()));
        tenant.setLogoUrl(request.getLogoUrl());
        tenant.setActive(true);
        return toResponse(tenantRepository.save(tenant));
    }

    @Transactional
    public TenantResponse update(String tenantId, TenantCreateRequest request) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant tenant was not found"));
        if (!tenant.getSlug().equals(request.getSlug().trim().toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Restaurant slug cannot be changed because it is the tenant identity");
        }
        tenant.setDisplayName(request.getDisplayName().trim());
        tenant.setAppName(request.getAppName() == null || request.getAppName().isBlank()
                ? request.getDisplayName().trim() : request.getAppName().trim());
        tenant.setPrimaryDomain(normalizePrimaryDomain(request.getPrimaryDomain()));
        tenant.setLogoUrl(request.getLogoUrl());
        return toResponse(tenantRepository.save(tenant));
    }

    @Transactional
    public TenantResponse deactivate(String tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant tenant was not found"));
        tenant.setActive(false);
        return toResponse(tenantRepository.save(tenant));
    }

    private String normalizePrimaryDomain(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String candidate = value.trim();
        if (!candidate.matches("(?i)^https?://.*")) {
            candidate = "https://" + candidate;
        }
        try {
            URI uri = new URI(candidate);
            String scheme = uri.getScheme();
            if (scheme == null || (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))
                    || uri.getHost() == null || uri.getUserInfo() != null
                    || (uri.getPath() != null && !uri.getPath().isBlank() && !"/".equals(uri.getPath()))
                    || uri.getQuery() != null || uri.getFragment() != null) {
                throw new IllegalArgumentException("Primary domain must be an HTTP or HTTPS origin without a path");
            }
            String host = uri.getHost().toLowerCase(Locale.ROOT);
            int parsedPort = uri.getPort();
            boolean defaultPort = ("https".equalsIgnoreCase(scheme) && parsedPort == 443)
                    || ("http".equalsIgnoreCase(scheme) && parsedPort == 80);
            String port = parsedPort < 0 || defaultPort ? "" : ":" + parsedPort;
            return scheme.toLowerCase(Locale.ROOT) + "://" + host + port;
        } catch (URISyntaxException exception) {
            throw new IllegalArgumentException("Invalid primary domain", exception);
        }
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
