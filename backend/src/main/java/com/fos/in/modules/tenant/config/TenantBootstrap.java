package com.fos.in.modules.tenant.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.tenant.entity.Tenant;
import com.fos.in.modules.tenant.repository.TenantRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class TenantBootstrap implements ApplicationRunner {

    private final TenantRepository tenantRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        com.fos.in.modules.tenant.context.TenantContext.setTenantId("ts-kitchen");
        try {
        if (!tenantRepository.existsById("ts-kitchen")) {
            Tenant tenant = new Tenant();
            tenant.setId("ts-kitchen");
            tenant.setSlug("ts-kitchen");
            tenant.setDisplayName("TS Kitchen");
            tenant.setAppName("TS Kitchen");
            tenant.setActive(true);
            tenantRepository.save(tenant);
            log.info("Bootstrapped default tenant: ts-kitchen");
        }
        } finally {
            com.fos.in.modules.tenant.context.TenantContext.clear();
        }
    }
}
