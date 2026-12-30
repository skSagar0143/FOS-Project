
package com.fos.in.modules.messaging.service;

import java.util.List;
import java.util.Properties;

import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.messaging.dto.KitchenEmailConfigurationRequest;
import com.fos.in.modules.messaging.dto.KitchenEmailConfigurationResponse;
import com.fos.in.modules.messaging.dto.KitchenEmailTestResponse;
import com.fos.in.modules.messaging.entity.KitchenEmailConfiguration;
import com.fos.in.modules.messaging.repository.KitchenEmailConfigurationRepository;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class KitchenEmailConfigurationServiceImpl implements KitchenEmailConfigurationService {

	private final KitchenEmailConfigurationRepository repository;
	private final SecretEncryptionService encryptionService;
	private final KitchenRepository kitchenRepository;

	@Override
	@Transactional
	public KitchenEmailConfigurationResponse saveConfiguration(Long userId, KitchenEmailConfigurationRequest request) {

		Kitchen kitchen = getKitchenForOwner(userId);
		Long kitchenId = kitchen.getId();

		KitchenEmailConfiguration configuration = repository.findByKitchenId(kitchenId)
				.orElseGet(KitchenEmailConfiguration::new);

		configuration.setKitchenId(kitchenId);
		configuration.setSmtpHost(request.getSmtpHost());
		configuration.setSmtpPort(request.getSmtpPort());
		configuration.setSmtpUsername(request.getSmtpUsername());

		if (request.getSmtpPassword() != null && !request.getSmtpPassword().isBlank()) {
			configuration.setSmtpPasswordEncrypted(encryptionService.encrypt(request.getSmtpPassword()));
		}

		if (configuration.getSmtpPasswordEncrypted() == null) {
			throw new IllegalArgumentException("SMTP password is required for the first configuration");
		}

		configuration.setFromEmail(request.getFromEmail());
		configuration.setFromName(request.getFromName());
		configuration.setStartTls(request.getStartTls());
		configuration.setEnabled(request.getEnabled());

		return toResponse(repository.save(configuration));
	}

	@Override
	@Transactional(readOnly = true)
	public KitchenEmailConfigurationResponse getConfiguration(Long userId) {

		Kitchen kitchen = getKitchenForOwner(userId);

		KitchenEmailConfiguration configuration = repository.findByKitchenId(kitchen.getId())
				.orElseThrow(() -> new IllegalArgumentException("Kitchen email configuration not found"));

		return toResponse(configuration);
	}

	private Kitchen getKitchenForOwner(Long userId) {

		List<Kitchen> kitchens = kitchenRepository.findAllByOwnerId(userId);

		if (kitchens.isEmpty()) {
			throw new IllegalArgumentException("No kitchen found for this owner");
		}

		if (kitchens.size() > 1) {
			throw new IllegalStateException("Multiple kitchens found. Kitchen selection is required.");
		}

		return kitchens.get(0);
	}

	private KitchenEmailConfigurationResponse toResponse(KitchenEmailConfiguration configuration) {

		return KitchenEmailConfigurationResponse.builder().kitchenId(configuration.getKitchenId())
				.smtpHost(configuration.getSmtpHost()).smtpPort(configuration.getSmtpPort())
				.smtpUsername(configuration.getSmtpUsername()).fromEmail(configuration.getFromEmail())
				.fromName(configuration.getFromName()).startTls(configuration.getStartTls())
				.enabled(configuration.getEnabled())
				.passwordConfigured(configuration.getSmtpPasswordEncrypted() != null).build();
	}

	@Override
	@Transactional(readOnly = true)
	public KitchenEmailTestResponse testEmail(Long userId) {

		Kitchen kitchen = getKitchenForOwner(userId);

		KitchenEmailConfiguration configuration = repository.findByKitchenId(kitchen.getId())
				.orElseThrow(() -> new IllegalArgumentException("Configure kitchen SMTP settings first"));

		if (configuration.getSmtpPasswordEncrypted() == null || configuration.getSmtpPasswordEncrypted().isBlank()) {
			throw new IllegalStateException("SMTP password is not configured");
		}

		String ownerEmail = kitchen.getOwner().getEmail();

		if (ownerEmail == null || ownerEmail.isBlank()) {
			throw new IllegalStateException("Kitchen owner email is not available");
		}

		try {
			String smtpPassword = encryptionService.decrypt(configuration.getSmtpPasswordEncrypted());

			JavaMailSenderImpl mailSender = new JavaMailSenderImpl();

			mailSender.setHost(configuration.getSmtpHost());
			mailSender.setPort(configuration.getSmtpPort());
			mailSender.setUsername(configuration.getSmtpUsername());
			mailSender.setPassword(smtpPassword);
			mailSender.setProtocol("smtp");
			mailSender.setDefaultEncoding("UTF-8");

			Properties properties = new Properties();
			properties.put("mail.smtp.auth", "true");
			properties.put("mail.smtp.starttls.enable", configuration.getStartTls().toString());
			properties.put("mail.smtp.starttls.required", configuration.getStartTls().toString());
			properties.put("mail.smtp.connectiontimeout", "5000");
			properties.put("mail.smtp.timeout", "5000");
			properties.put("mail.smtp.writetimeout", "5000");

			mailSender.setJavaMailProperties(properties);

			MimeMessage mimeMessage = mailSender.createMimeMessage();

			MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, false, "UTF-8");

			helper.setFrom(configuration.getFromEmail(), configuration.getFromName());

			helper.setTo(ownerEmail);
			helper.setSubject("Kitchen SMTP Configuration Test");
			helper.setText("Your kitchen email configuration is working correctly.\n\n"
					+ "This is a test email from FoodOrderSystem.");

			mailSender.send(mimeMessage);

			return KitchenEmailTestResponse.builder().success(true)
					.message("Test email sent successfully to your registered email address.").build();

		} catch (Exception exception) {
			throw new IllegalStateException(
					"SMTP test failed. Please verify your SMTP host, port, " + "username, password and TLS settings.");
		}
	}

}
