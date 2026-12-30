
package com.fos.in.modules.payment.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Service;

import com.fos.in.modules.payment.config.RazorpayProperties;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RazorpayWebhookSignatureServiceImpl implements RazorpayWebhookSignatureService {

	private final RazorpayProperties razorpayProperties;

	@Override
	public boolean verifyWebhookSignature(String payload, String razorpaySignature) {

		try {
			if (payload == null || razorpaySignature == null || razorpayProperties.getWebhookSecret() == null
					|| razorpayProperties.getWebhookSecret().isBlank()) {
				return false;
			}

			Mac mac = Mac.getInstance("HmacSHA256");

			SecretKeySpec secretKey = new SecretKeySpec(
					razorpayProperties.getWebhookSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");

			mac.init(secretKey);

			byte[] generatedSignature = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));

			String expectedSignature = HexFormat.of().formatHex(generatedSignature);

			return MessageDigest.isEqual(expectedSignature.getBytes(StandardCharsets.UTF_8),
					razorpaySignature.getBytes(StandardCharsets.UTF_8));

		} catch (Exception exception) {
			throw new IllegalStateException("Unable to verify Razorpay webhook signature", exception);
		}
	}
}
