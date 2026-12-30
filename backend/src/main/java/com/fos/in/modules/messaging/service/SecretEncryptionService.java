package com.fos.in.modules.messaging.service;

public interface SecretEncryptionService {

	String encrypt(String plainText);

	String decrypt(String encryptedText);
}