package com.fos.in.modules.messaging.service;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "mock", matchIfMissing = true)
public class MockSmsServiceImpl implements SmsService {

	@Override
	public void sendSms(String phoneNumber, String message) {

		if (phoneNumber == null || phoneNumber.isBlank()) {
			throw new IllegalArgumentException("Phone number is required");
		}

		log.info("SMS mock delivery requested for phone number ending in {}",
				phoneNumber.length() >= 4 ? phoneNumber.substring(phoneNumber.length() - 4) : "****");
	}
}
