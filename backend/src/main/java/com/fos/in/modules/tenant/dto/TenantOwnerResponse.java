package com.fos.in.modules.tenant.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class TenantOwnerResponse {
    private Long userId;
    private String tenantId;
    private String fullName;
    private String email;
    private String phone;
    private String role;
    private String status;
}
