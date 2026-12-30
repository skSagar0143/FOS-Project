
package com.fos.in.modules.payment.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;

@Configuration
public class RazorpayClientConfig {

	@Bean
	public RestClient razorpayRestClient(RazorpayProperties properties) {

		return RestClient.builder().baseUrl(properties.getBaseUrl())
				.defaultHeaders(headers -> headers.setBasicAuth(properties.getKeyId(), properties.getKeySecret()))
				.defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json").build();
	}
}
