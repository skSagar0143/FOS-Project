package com.fos.in.modules.payment.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@ConfigurationProperties(prefix = "razorpay")
public class RazorpayProperties {

	private String keyId;

	private String keySecret;

	private String webhookSecret;

	private String baseUrl;
}