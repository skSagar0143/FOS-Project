package com.fos.in.modules.tenant.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
@Getter @Setter
public class TenantCreateRequest {
    @NotBlank
    @Pattern(regexp = "^[a-z0-9][a-z0-9-]{1,63}$", message = "Slug must contain lowercase letters, numbers or hyphens")
    private String slug;
    @NotBlank @Size(max = 150)
    private String displayName;
    @Size(max = 100)
    private String appName;
    @Size(max = 255)
    private String primaryDomain;
    @Size(max = 500)
    private String logoUrl;
}
