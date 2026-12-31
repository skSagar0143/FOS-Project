package com.fos.in.modules.payment.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.payment.entity.TenantRazorpayConfiguration;

public interface TenantRazorpayConfigurationRepository
        extends JpaRepository<TenantRazorpayConfiguration, Long> {

    Optional<TenantRazorpayConfiguration> findFirstByEnabledTrueOrderByUpdatedAtDesc();
}
