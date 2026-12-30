package com.fos.in.modules.tenant.controller;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.fos.in.modules.tenant.dto.TenantCreateRequest;
import com.fos.in.modules.tenant.dto.TenantResponse;
import com.fos.in.modules.tenant.service.TenantProvisioningService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
@RestController
@RequestMapping("/api/platform/tenants")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class PlatformTenantController {
    private final TenantProvisioningService tenantProvisioningService;
    @PostMapping
    public ResponseEntity<TenantResponse> createTenant(@Valid @RequestBody TenantCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tenantProvisioningService.create(request));
    }
    @GetMapping
    public ResponseEntity<List<TenantResponse>> getTenants() {
        return ResponseEntity.ok(tenantProvisioningService.findAll());
    }
}
