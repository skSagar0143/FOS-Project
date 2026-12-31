package com.fos.in.modules.payment.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class TenantRazorpayConfigurationResponse {
    private String tenantId;
    private String keyId;
    private String baseUrl;
    private boolean configured;
    private boolean enabled;
}
