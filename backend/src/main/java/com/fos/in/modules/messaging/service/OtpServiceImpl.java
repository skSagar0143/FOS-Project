package com.fos.in.modules.messaging.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.entity.OtpRecord;
import com.fos.in.modules.messaging.enums.OtpPurpose;
import com.fos.in.modules.messaging.repository.OtpRecordRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class OtpServiceImpl implements OtpService {

	private static final int OTP_EXPIRY_MINUTES = 5;
	private static final int MAX_ATTEMPTS = 5;
	private static final int RESEND_WAIT_SECONDS = 60;

	private final OtpRecordRepository otpRepository;
	private final UserRepository userRepository;
	private final EmailService emailService;
	private final SmsService smsService;
	private final PasswordEncoder passwordEncoder;

	private final SecureRandom secureRandom = new SecureRandom();

	@Override
	public void sendOtp(Long userId, OtpPurpose purpose) {

		if (purpose == null) {
			throw new IllegalArgumentException("OTP purpose is required");
		}

		if (purpose == OtpPurpose.PHONE_VERIFICATION) {
			throw new IllegalStateException("SMS OTP delivery is not configured yet");
		}

		User user = userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));

		List<OtpRecord> existingRecords = otpRepository.findAllByUserIdAndPurposeAndConsumedFalse(userId, purpose);

		LocalDateTime now = LocalDateTime.now();

		for (OtpRecord existing : existingRecords) {

			if (existing.getCreatedAt().plusSeconds(RESEND_WAIT_SECONDS).isAfter(now)) {
				throw new IllegalStateException("Please wait before requesting another OTP");
			}

			existing.setConsumed(true);
		}

		otpRepository.saveAll(existingRecords);

		String otp = String.format("%06d", secureRandom.nextInt(1_000_000));

		OtpRecord record = new OtpRecord();
		record.setUser(user);
		record.setPurpose(purpose);
		record.setCodeHash(passwordEncoder.encode(otp));
		record.setExpiresAt(now.plusMinutes(OTP_EXPIRY_MINUTES));
		record.setAttempts(0);
		record.setConsumed(false);

		otpRepository.save(record);

		String subject = purpose == OtpPurpose.EMAIL_VERIFICATION ? "Email Verification OTP" : "Password Reset OTP";

		String body = "Your OTP is: " + otp + "\n\nThis OTP expires in 5 minutes."
				+ "\nDo not share this OTP with anyone.";

		if (user.getEmail() != null && !user.getEmail().isBlank()) {
			emailService.sendEmail(user.getEmail(), subject, body);
			log.info("OTP email delivery requested for user ID: {}", userId);
		} else if (purpose == OtpPurpose.PASSWORD_RESET && user.getPhone() != null && !user.getPhone().isBlank()) {
			smsService.sendSms(user.getPhone(), "Your FoodOrderSystem password reset OTP is " + otp
					+ ". It expires in 5 minutes. Do not share it.");
			log.info("Password reset SMS delivery requested for user ID: {}", userId);
		} else {
			throw new IllegalStateException("No supported contact method is available for OTP delivery");
		}
	}

	@Override
	@Transactional(noRollbackFor = { IllegalArgumentException.class, IllegalStateException.class })
	public void verifyOtp(Long userId, OtpPurpose purpose, String otp) {

		if (otp == null || !otp.matches("\\d{6}")) {
			throw new IllegalArgumentException("Invalid OTP format");
		}

		OtpRecord record = otpRepository
				.findFirstByUserIdAndPurposeAndConsumedFalseOrderByCreatedAtDesc(userId, purpose)
				.orElseThrow(() -> new IllegalArgumentException("OTP not found or already used"));

		if (record.getExpiresAt().isBefore(LocalDateTime.now())) {
			record.setConsumed(true);
			otpRepository.save(record);
			throw new IllegalStateException("OTP has expired");
		}

		if (record.getAttempts() >= MAX_ATTEMPTS) {
			record.setConsumed(true);
			otpRepository.save(record);
			throw new IllegalStateException("Maximum OTP attempts exceeded");
		}

		record.setAttempts(record.getAttempts() + 1);

		if (!passwordEncoder.matches(otp, record.getCodeHash())) {

			if (record.getAttempts() >= MAX_ATTEMPTS) {
				record.setConsumed(true);
			}

			otpRepository.save(record);
			throw new IllegalArgumentException("Incorrect OTP");
		}

		User user = record.getUser();

		if (purpose == OtpPurpose.EMAIL_VERIFICATION) {
			user.setEmailVerified(true);
			userRepository.save(user);
		}

		record.setConsumed(true);
		otpRepository.save(record);

		log.info("OTP verified successfully for user ID: {}", userId);
	}
}
