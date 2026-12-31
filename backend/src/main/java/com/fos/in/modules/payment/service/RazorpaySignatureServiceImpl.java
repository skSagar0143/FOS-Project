
package com.fos.in.modules.payment.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Service;



import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RazorpaySignatureServiceImpl implements RazorpaySignatureService {

	private final TenantRazorpayConfigurationService configurationService;

	@Override
	public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {

		try {
			String payload = razorpayOrderId + "|" + razorpayPaymentId;

			Mac mac = Mac.getInstance("HmacSHA256");

			SecretKeySpec secretKey = new SecretKeySpec(
					configurationService.getCredentials().keySecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");

			mac.init(secretKey);

			byte[] generatedSignature = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));

			String expectedSignature = HexFormat.of().formatHex(generatedSignature);

			return MessageDigest.isEqual(expectedSignature.getBytes(StandardCharsets.UTF_8),
					razorpaySignature.getBytes(StandardCharsets.UTF_8));

		} catch (Exception exception) {
			throw new IllegalStateException("Unable to verify Razorpay payment signature", exception);
		}
	}
}
