package com.fos.in.modules.messaging.service;

import com.fos.in.modules.messaging.enums.OtpPurpose;

public interface OtpService {

	void sendOtp(Long userId, OtpPurpose purpose);

	void verifyOtp(Long userId, OtpPurpose purpose, String otp);
}
