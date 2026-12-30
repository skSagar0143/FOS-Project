package com.fos.in.modules.tenant.dto;
import lombok.Builder;
import lombok.Getter;
@Getter @Builder
public class TenantResponse {
    private String tenantId;
    private String slug;
    private String displayName;
    private String appName;
    private String primaryDomain;
    private String logoUrl;
    private boolean active;
}
