package com.fos.in.modules.payment.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import com.fos.in.modules.messaging.service.SecretEncryptionService;
import com.fos.in.modules.payment.config.RazorpayProperties;
import com.fos.in.modules.payment.entity.TenantRazorpayConfiguration;
import com.fos.in.modules.payment.repository.TenantRazorpayConfigurationRepository;
import com.fos.in.modules.tenant.context.TenantContext;

class TenantRazorpayConfigurationServiceTest {

    private final TenantRazorpayConfigurationRepository repository = mock(TenantRazorpayConfigurationRepository.class);
    private final SecretEncryptionService encryptionService = mock(SecretEncryptionService.class);
    private final RazorpayProperties platformProperties = new RazorpayProperties();
    private final TenantRazorpayConfigurationService service =
            new TenantRazorpayConfigurationService(repository, encryptionService, platformProperties);

    @AfterEach
    void clearTenantContext() {
        TenantContext.clear();
    }

    @Test
    void decryptsCredentialsFromTheCurrentTenantConfiguration() {
        TenantContext.setTenantId("restaurant-a");
        TenantRazorpayConfiguration config = new TenantRazorpayConfiguration();
        config.setKeyId("rzp_restaurant_a");
        config.setEncryptedKeySecret("encrypted-key");
        config.setEncryptedWebhookSecret("encrypted-webhook");
        config.setBaseUrl("https://api.razorpay.com/v1");
        when(repository.findFirstByEnabledTrueOrderByUpdatedAtDesc()).thenReturn(Optional.of(config));
        when(encryptionService.decrypt("encrypted-key")).thenReturn("restaurant-a-secret");
        when(encryptionService.decrypt("encrypted-webhook")).thenReturn("restaurant-a-webhook");

        TenantRazorpayConfigurationService.Credentials credentials = service.getCredentials();

        assertEquals("rzp_restaurant_a", credentials.keyId());
        assertEquals("restaurant-a-secret", credentials.keySecret());
        assertEquals("restaurant-a-webhook", credentials.webhookSecret());
    }

    @Test
    void doesNotUsePlatformCredentialsForAnotherRestaurant() {
        TenantContext.setTenantId("restaurant-b");
        platformProperties.setKeyId("platform-key");
        platformProperties.setKeySecret("platform-secret");
        platformProperties.setWebhookSecret("platform-webhook");
        platformProperties.setBaseUrl("https://api.razorpay.com/v1");
        when(repository.findFirstByEnabledTrueOrderByUpdatedAtDesc()).thenReturn(Optional.empty());

        assertThrows(IllegalStateException.class, service::getCredentials);
    }

    @Test
    void preservesEnvironmentCredentialsForExistingTsKitchenTenant() {
        TenantContext.setTenantId("ts-kitchen");
        platformProperties.setKeyId("ts-key");
        platformProperties.setKeySecret("ts-secret");
        platformProperties.setWebhookSecret("ts-webhook");
        platformProperties.setBaseUrl("https://api.razorpay.com/v1");
        when(repository.findFirstByEnabledTrueOrderByUpdatedAtDesc()).thenReturn(Optional.empty());

        TenantRazorpayConfigurationService.Credentials credentials = service.getCredentials();

        assertEquals("ts-key", credentials.keyId());
        assertEquals("ts-secret", credentials.keySecret());
        assertEquals("ts-webhook", credentials.webhookSecret());
    }

    @Test
    void refusesToResolveCredentialsWithoutRestaurantContext() {
        when(repository.findFirstByEnabledTrueOrderByUpdatedAtDesc()).thenReturn(Optional.empty());

        assertThrows(IllegalStateException.class, service::getCredentials);
    }
}
