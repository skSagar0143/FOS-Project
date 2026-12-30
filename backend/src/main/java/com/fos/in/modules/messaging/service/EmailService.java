package com.fos.in.modules.messaging.service;

public interface EmailService {

	void sendEmail(String to, String subject, String body);

}
