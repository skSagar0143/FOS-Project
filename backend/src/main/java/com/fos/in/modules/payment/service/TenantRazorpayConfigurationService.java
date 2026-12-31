package com.fos.in.modules.payment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.service.SecretEncryptionService;
import com.fos.in.modules.payment.config.RazorpayProperties;
import com.fos.in.modules.payment.dto.TenantRazorpayConfigurationRequest;
import com.fos.in.modules.payment.dto.TenantRazorpayConfigurationResponse;
import com.fos.in.modules.payment.entity.TenantRazorpayConfiguration;
import com.fos.in.modules.payment.repository.TenantRazorpayConfigurationRepository;
import com.fos.in.modules.tenant.context.TenantContext;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TenantRazorpayConfigurationService {

    private static final String DEFAULT_BASE_URL = "https://api.razorpay.com/v1";

    private final TenantRazorpayConfigurationRepository repository;
    private final SecretEncryptionService encryptionService;
    private final RazorpayProperties platformProperties;

    public record Credentials(String keyId, String keySecret, String webhookSecret, String baseUrl) {}

    @Transactional
    public TenantRazorpayConfigurationResponse save(TenantRazorpayConfigurationRequest request) {
        String tenantId = requireRestaurantTenant();
        TenantRazorpayConfiguration config = repository.findFirstByEnabledTrueOrderByUpdatedAtDesc()
                .orElseGet(TenantRazorpayConfiguration::new);
        config.setKeyId(request.getKeyId().trim());
        config.setEncryptedKeySecret(encryptionService.encrypt(request.getKeySecret()));
        config.setEncryptedWebhookSecret(encryptionService.encrypt(request.getWebhookSecret()));
        config.setBaseUrl(DEFAULT_BASE_URL);
        config.setEnabled(true);
        return toResponse(repository.save(config));
    }

    @Transactional(readOnly = true)
    public TenantRazorpayConfigurationResponse getCurrent() {
        TenantRazorpayConfiguration config = repository.findFirstByEnabledTrueOrderByUpdatedAtDesc().orElse(null);
        return config == null
                ? TenantRazorpayConfigurationResponse.builder().tenantId(TenantContext.getTenantId()).configured(false).enabled(false).build()
                : toResponse(config);
    }

    @Transactional(readOnly = true)
    public Credentials getCredentials() {
        String tenantId = requireRestaurantTenant();
        TenantRazorpayConfiguration config = repository.findFirstByEnabledTrueOrderByUpdatedAtDesc().orElse(null);
        if (config != null) {
            return new Credentials(config.getKeyId(), encryptionService.decrypt(config.getEncryptedKeySecret()),
                    encryptionService.decrypt(config.getEncryptedWebhookSecret()), config.getBaseUrl());
        }
        // Preserve the existing TS Kitchen environment configuration during migration.
        if ("ts-kitchen".equals(tenantId) && hasPlatformCredentials()) {
            return new Credentials(platformProperties.getKeyId(), platformProperties.getKeySecret(),
                    platformProperties.getWebhookSecret(), platformProperties.getBaseUrl());
        }
        throw new IllegalStateException("Razorpay is not configured for this restaurant");
    }

    private boolean hasPlatformCredentials() {
        return platformProperties.getKeyId() != null && !platformProperties.getKeyId().isBlank()
                && platformProperties.getKeySecret() != null && !platformProperties.getKeySecret().isBlank()
                && platformProperties.getWebhookSecret() != null && !platformProperties.getWebhookSecret().isBlank();
    }

    private String requireRestaurantTenant() {
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank() || "__platform__".equals(tenantId)
                || "__no_tenant__".equals(tenantId)) {
            throw new IllegalStateException("A restaurant tenant context is required");
        }
        return tenantId;
    }

    private TenantRazorpayConfigurationResponse toResponse(TenantRazorpayConfiguration config) {
        return TenantRazorpayConfigurationResponse.builder().tenantId(TenantContext.getTenantId()).keyId(config.getKeyId())
                .baseUrl(config.getBaseUrl()).configured(true).enabled(config.isEnabled()).build();
    }
}
