
package com.fos.in.modules.messaging.service;

import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.Properties;

import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import com.fos.in.modules.messaging.entity.KitchenEmailConfiguration;
import com.fos.in.modules.messaging.repository.KitchenEmailConfigurationRepository;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class KitchenEmailSenderServiceImpl implements KitchenEmailSenderService {

	private final KitchenEmailConfigurationRepository configurationRepository;
	private final SecretEncryptionService encryptionService;

	@Override
	public void sendEmail(Long kitchenId, String to, String subject, String body) {

		if (kitchenId == null) {
			throw new IllegalArgumentException("Kitchen ID is required");
		}

		if (to == null || to.isBlank()) {
			throw new IllegalArgumentException("Recipient email is required");
		}

		KitchenEmailConfiguration configuration = configurationRepository.findByKitchenId(kitchenId)
				.orElseThrow(() -> new IllegalStateException("Kitchen email configuration not found"));

		if (!Boolean.TRUE.equals(configuration.getEnabled())) {
			throw new IllegalStateException("Kitchen email configuration is disabled");
		}

		validateConfiguration(configuration);

		validatePublicSmtpHost(configuration.getSmtpHost());

		String password = encryptionService.decrypt(configuration.getSmtpPasswordEncrypted());

		JavaMailSenderImpl mailSender = new JavaMailSenderImpl();

		mailSender.setHost(configuration.getSmtpHost());
		mailSender.setPort(configuration.getSmtpPort());
		mailSender.setUsername(configuration.getSmtpUsername());
		mailSender.setPassword(password);
		mailSender.setProtocol("smtp");
		mailSender.setDefaultEncoding(StandardCharsets.UTF_8.name());

		Properties properties = mailSender.getJavaMailProperties();

		properties.put("mail.smtp.auth", "true");
		boolean startTls = Boolean.TRUE.equals(configuration.getStartTls());

		properties.put("mail.smtp.starttls.enable", startTls);
		properties.put("mail.smtp.starttls.required", startTls);
		properties.put("mail.smtp.ssl.enable", configuration.getSmtpPort() == 465 && !startTls);

		properties.put("mail.smtp.connectiontimeout", "5000");
		properties.put("mail.smtp.timeout", "5000");
		properties.put("mail.smtp.writetimeout", "5000");

		try {
			MimeMessage mimeMessage = mailSender.createMimeMessage();

			MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, false, StandardCharsets.UTF_8.name());

			helper.setFrom(configuration.getFromEmail(), configuration.getFromName());

			helper.setTo(to);
			helper.setSubject(subject);
			helper.setText(body, false);

			mailSender.send(mimeMessage);

			log.info("Kitchen email sent successfully. kitchenId={}, recipient={}", kitchenId, to);

		} catch (Exception exception) {

			log.error("Kitchen email sending failed. kitchenId={}, recipient={}", kitchenId, to);

			throw new IllegalStateException("Kitchen email delivery failed", exception);
		}
	}

	private void validateConfiguration(KitchenEmailConfiguration configuration) {

		if (configuration.getSmtpHost() == null || configuration.getSmtpHost().isBlank()) {
			throw new IllegalStateException("SMTP host is missing");
		}

		if (configuration.getSmtpPort() == null || configuration.getSmtpPort() < 1
				|| configuration.getSmtpPort() > 65535) {
			throw new IllegalStateException("Invalid SMTP port");
		}

		if (configuration.getSmtpUsername() == null || configuration.getSmtpUsername().isBlank()) {
			throw new IllegalStateException("SMTP username is missing");
		}

		if (configuration.getSmtpPasswordEncrypted() == null || configuration.getSmtpPasswordEncrypted().isBlank()) {
			throw new IllegalStateException("SMTP password is not configured");
		}

		if (configuration.getFromEmail() == null || configuration.getFromEmail().isBlank()) {
			throw new IllegalStateException("Sender email is missing");
		}

		if (configuration.getFromName() == null || configuration.getFromName().isBlank()) {
			throw new IllegalStateException("Sender name is missing");
		}
	}

	private void validatePublicSmtpHost(String host) {

		try {
			InetAddress[] addresses = InetAddress.getAllByName(host);

			if (addresses.length == 0) {
				throw new IllegalStateException("SMTP host could not be resolved");
			}

			for (InetAddress address : addresses) {

				byte[] bytes = address.getAddress();

				if (address.isAnyLocalAddress() || address.isLoopbackAddress() || address.isLinkLocalAddress()
						|| address.isSiteLocalAddress() || address.isMulticastAddress() || isReservedAddress(bytes)) {

					throw new IllegalArgumentException("SMTP host resolves to a restricted network address");
				}
			}

		} catch (IllegalArgumentException exception) {
			throw exception;
		} catch (Exception exception) {
			throw new IllegalArgumentException("Invalid or unreachable SMTP host", exception);
		}
	}

	private boolean isReservedAddress(byte[] address) {

		if (address.length == 4) {

			int first = address[0] & 0xFF;
			int second = address[1] & 0xFF;

			return first == 0 || first == 100 && second >= 64 && second <= 127 || first == 192 && second == 0
					|| first == 192 && second == 88 || first == 198 && (second == 18 || second == 19)
					|| first == 198 && second == 51 || first == 203 && second == 0 || first >= 224;
		}

		if (address.length == 16) {

			int first = address[0] & 0xFF;
			int second = address[1] & 0xFF;

			return (first & 0xFE) == 0xFC || first == 0xFE && (second & 0xC0) == 0x80 || first == 0xFF
					|| first == 0x20 && second == 0x01 && (address[2] & 0xFF) == 0x0D && (address[3] & 0xFF) == 0xB8;
		}

		return true;
	}
}
