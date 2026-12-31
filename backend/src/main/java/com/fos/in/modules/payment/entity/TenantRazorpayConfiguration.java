package com.fos.in.modules.payment.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.TenantId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "tenant_razorpay_configurations")
@Getter
@Setter
public class TenantRazorpayConfiguration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @TenantId
    @Column(name = "tenant_id", nullable = false, length = 64, updatable = false, unique = true)
    private String tenantId;

    @Column(name = "key_id", nullable = false, length = 150)
    private String keyId;

    @Column(name = "encrypted_key_secret", nullable = false, length = 1000)
    private String encryptedKeySecret;

    @Column(name = "encrypted_webhook_secret", nullable = false, length = 1000)
    private String encryptedWebhookSecret;

    @Column(name = "base_url", nullable = false, length = 255)
    private String baseUrl = "https://api.razorpay.com/v1";

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
