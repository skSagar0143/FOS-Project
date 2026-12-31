package com.fos.in.modules.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TenantRazorpayConfigurationRequest {

    @NotBlank
    @Size(max = 150)
    private String keyId;

    @NotBlank
    @Size(max = 500)
    private String keySecret;

    @NotBlank
    @Size(max = 500)
    private String webhookSecret;

    @NotBlank
    @Pattern(regexp = "^https://api\\.razorpay\\.com/v1$")
    private String baseUrl = "https://api.razorpay.com/v1";
}
