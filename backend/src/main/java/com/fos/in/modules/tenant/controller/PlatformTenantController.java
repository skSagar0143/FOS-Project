package com.fos.in.modules.tenant.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.kitchen.dto.KitchenRequest;
import com.fos.in.modules.kitchen.dto.KitchenResponse;
import com.fos.in.modules.tenant.dto.TenantCreateRequest;
import com.fos.in.modules.tenant.dto.TenantOwnerCreateRequest;
import com.fos.in.modules.tenant.dto.TenantOwnerResponse;
import com.fos.in.modules.tenant.dto.TenantResponse;
import com.fos.in.modules.tenant.service.TenantKitchenProvisioningService;
import com.fos.in.modules.tenant.service.TenantOwnerProvisioningService;
import com.fos.in.modules.tenant.service.TenantProvisioningService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/platform/tenants")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class PlatformTenantController {

    private final TenantProvisioningService tenantProvisioningService;
    private final TenantOwnerProvisioningService tenantOwnerProvisioningService;
    private final TenantKitchenProvisioningService tenantKitchenProvisioningService;

    @PostMapping
    public ResponseEntity<TenantResponse> createTenant(@Valid @RequestBody TenantCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tenantProvisioningService.create(request));
    }

    @PutMapping("/{tenantId}")
    public ResponseEntity<TenantResponse> updateTenant(@PathVariable String tenantId,
            @Valid @RequestBody TenantCreateRequest request) {
        return ResponseEntity.ok(tenantProvisioningService.update(tenantId, request));
    }

    @DeleteMapping("/{tenantId}")
    public ResponseEntity<TenantResponse> deactivateTenant(@PathVariable String tenantId) {
        return ResponseEntity.ok(tenantProvisioningService.deactivate(tenantId));
    }

    @GetMapping("/{tenantId}/owner")
    public ResponseEntity<TenantOwnerResponse> getTenantOwner(@PathVariable String tenantId) {
        return ResponseEntity.ok(tenantOwnerProvisioningService.findOwner(tenantId));
    }

    @PostMapping("/{tenantId}/owner")
    public ResponseEntity<TenantOwnerResponse> createTenantOwner(@PathVariable String tenantId,
            @Valid @RequestBody TenantOwnerCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(tenantOwnerProvisioningService.createOwner(tenantId, request));
    }

    @PostMapping("/{tenantId}/kitchen")
    public ResponseEntity<KitchenResponse> createTenantKitchen(@PathVariable String tenantId,
            @Valid @RequestBody KitchenRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(tenantKitchenProvisioningService.createKitchen(tenantId, request));
    }

    @GetMapping
    public ResponseEntity<List<TenantResponse>> getTenants() {
        return ResponseEntity.ok(tenantProvisioningService.findAll());
    }
}
