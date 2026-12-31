package com.fos.in.modules.payment.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fos.in.modules.payment.dto.TenantRazorpayConfigurationRequest;
import com.fos.in.modules.payment.dto.TenantRazorpayConfigurationResponse;
import com.fos.in.modules.payment.service.TenantRazorpayConfigurationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/kitchen/payment-gateway/razorpay")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('KITCHEN_OWNER','KITCHEN_MANAGER')")
public class TenantRazorpayConfigurationController {

    private final TenantRazorpayConfigurationService configurationService;

    @GetMapping
    public ResponseEntity<TenantRazorpayConfigurationResponse> getConfiguration() {
        return ResponseEntity.ok(configurationService.getCurrent());
    }

    @PutMapping
    public ResponseEntity<TenantRazorpayConfigurationResponse> saveConfiguration(
            @Valid @RequestBody TenantRazorpayConfigurationRequest request) {
        return ResponseEntity.ok(configurationService.save(request));
    }
}
