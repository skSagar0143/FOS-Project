package com.fos.in.modules.tenant.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fos.in.modules.kitchen.dto.KitchenRequest;
import com.fos.in.modules.kitchen.dto.KitchenResponse;
import com.fos.in.modules.kitchen.service.KitchenService;
import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.repository.TenantRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TenantKitchenProvisioningService {

    private final TenantRepository tenantRepository;
    private final KitchenService kitchenService;
    private final PlatformTransactionManager transactionManager;

    public KitchenResponse createKitchen(String tenantId, KitchenRequest request) {
        var tenant = tenantRepository.findByIdAndActiveTrue(tenantId)
                .orElseThrow(() -> new IllegalArgumentException("Active restaurant tenant was not found"));

        if (request.getOwnerUserId() == null) {
            throw new IllegalArgumentException("Please select a kitchen owner");
        }

        TenantContext.setTenantId(tenant.getId());
        try {
            return new TransactionTemplate(transactionManager).execute(status -> {
                if (!kitchenService.getAllKitchens().isEmpty()) {
                    throw new IllegalArgumentException("This restaurant already has a kitchen");
                }
                return kitchenService.createKitchen(request);
            });
        } finally {
            TenantContext.clear();
        }
    }
}
