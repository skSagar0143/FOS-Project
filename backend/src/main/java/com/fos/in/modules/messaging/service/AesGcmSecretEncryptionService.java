
package com.fos.in.modules.messaging.service;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AesGcmSecretEncryptionService implements SecretEncryptionService {

	private static final int IV_LENGTH = 12;
	private static final int TAG_LENGTH = 128;
	private static final int KEY_LENGTH = 32;

	private final SecretKeySpec secretKey;
	private final SecureRandom secureRandom = new SecureRandom();

	public AesGcmSecretEncryptionService(@Value("${app.security.encryption-key}") String encodedKey) {

		byte[] key = null;

		try {
			key = Base64.getDecoder().decode(encodedKey);

			if (key.length != KEY_LENGTH) {
				throw new IllegalArgumentException("Encryption key must contain exactly 32 bytes");
			}

			this.secretKey = new SecretKeySpec(key, "AES");

		} catch (IllegalArgumentException exception) {
			throw new IllegalStateException("Invalid application encryption key", exception);
		} finally {
			if (key != null) {
				Arrays.fill(key, (byte) 0);
			}
		}
	}

	@Override
	public String encrypt(String plainText) {

		if (plainText == null || plainText.isBlank()) {
			throw new IllegalArgumentException("Plain text cannot be empty");
		}

		byte[] plainBytes = null;

		try {
			byte[] iv = new byte[IV_LENGTH];
			secureRandom.nextBytes(iv);

			plainBytes = plainText.getBytes(StandardCharsets.UTF_8);

			Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
			cipher.init(Cipher.ENCRYPT_MODE, secretKey, new GCMParameterSpec(TAG_LENGTH, iv));

			byte[] encrypted = cipher.doFinal(plainBytes);

			ByteBuffer buffer = ByteBuffer.allocate(iv.length + encrypted.length);

			buffer.put(iv);
			buffer.put(encrypted);

			return Base64.getEncoder().encodeToString(buffer.array());

		} catch (Exception exception) {
			throw new IllegalStateException("Could not encrypt SMTP credentials", exception);
		} finally {
			if (plainBytes != null) {
				Arrays.fill(plainBytes, (byte) 0);
			}
		}
	}

	@Override
	public String decrypt(String encryptedText) {

		if (encryptedText == null || encryptedText.isBlank()) {
			throw new IllegalArgumentException("Encrypted value cannot be empty");
		}

		byte[] decoded = null;
		byte[] decrypted = null;

		try {
			decoded = Base64.getDecoder().decode(encryptedText);

			if (decoded.length <= IV_LENGTH + 16) {
				throw new IllegalArgumentException("Invalid encrypted value");
			}

			ByteBuffer buffer = ByteBuffer.wrap(decoded);

			byte[] iv = new byte[IV_LENGTH];
			buffer.get(iv);

			byte[] encrypted = new byte[buffer.remaining()];
			buffer.get(encrypted);

			Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
			cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(TAG_LENGTH, iv));

			decrypted = cipher.doFinal(encrypted);

			return new String(decrypted, StandardCharsets.UTF_8);

		} catch (Exception exception) {
			throw new IllegalStateException("Could not decrypt SMTP credentials", exception);
		} finally {
			if (decoded != null) {
				Arrays.fill(decoded, (byte) 0);
			}

			if (decrypted != null) {
				Arrays.fill(decrypted, (byte) 0);
			}
		}
	}
}
