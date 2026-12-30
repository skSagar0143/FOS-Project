package com.fos.in.modules.messaging.service;

public interface SmsService {

	void sendSms(String phoneNumber, String message);
}
