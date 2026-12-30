
package com.fos.in.modules.messaging.service.fast2s;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.fos.in.modules.messaging.service.SmsService;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "fast2sms")
public class Fast2SmsServiceImpl implements SmsService {

	private final RestClient restClient;
	private final String apiKey;

	public Fast2SmsServiceImpl(@Value("${app.sms.fast2sms.url}") String apiUrl,
			@Value("${app.sms.fast2sms.api-key}") String apiKey) {

		this.restClient = RestClient.builder().baseUrl(apiUrl).build();

		this.apiKey = apiKey;
	}

	@Override
	public void sendSms(String phoneNumber, String message) {

		if (apiKey == null || apiKey.isBlank()) {
			throw new IllegalStateException("Fast2SMS API key is not configured");
		}

		if (phoneNumber == null || phoneNumber.isBlank()) {
			throw new IllegalArgumentException("Phone number is required");
		}

		if (message == null || message.isBlank()) {
			throw new IllegalArgumentException("SMS message is required");
		}

		String mobile = phoneNumber.replaceAll("[^0-9]", "");

		if (mobile.length() == 12 && mobile.startsWith("91")) {
			mobile = mobile.substring(2);
		}

		if (!mobile.matches("[6-9][0-9]{9}")) {
			throw new IllegalArgumentException("Invalid Indian mobile number");
		}

		Map<String, Object> request = Map.of("route", "q", "message", message, "numbers", mobile);

		Map<?, ?> response = restClient.post().uri("").header("Authorization", apiKey)
				.contentType(MediaType.APPLICATION_JSON).body(request).retrieve().body(Map.class);

		if (response == null || !Boolean.TRUE.equals(response.get("return"))) {
			log.error("Fast2SMS rejected the SMS request");
			throw new IllegalStateException("SMS provider rejected the request");
		}

		log.info("SMS request accepted by Fast2SMS");
	}
}
