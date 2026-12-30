package com.fos.in.modules.messaging.service;

import java.util.List;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.fos.in.modules.messaging.entity.NotificationDelivery;
import com.fos.in.modules.messaging.enums.NotificationChannel;
import com.fos.in.modules.messaging.exception.InvalidDeviceTokenException;
import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.entity.Tenant;
import com.fos.in.modules.tenant.repository.TenantRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationDeliveryWorker {

	private final NotificationDeliveryProcessor processor;
	private final NotificationRedisSignalService redisSignalService;
	private final EmailService emailService;
	private final KitchenEmailSenderService kitchenEmailSenderService;
	private final SmsService smsService;
	private final ObjectProvider<PushNotificationService> pushNotificationServiceProvider;
	private final TenantRepository tenantRepository;

	@Scheduled(fixedDelayString = "${app.notification.delivery.poll-interval-ms:5000}")
	public void processSignalledDeliveries() {

		Boolean signalReceived = redisSignalService.consumeSignal();

		if (Boolean.FALSE.equals(signalReceived)) {
			return;
		}

		if (signalReceived == null) {
			log.warn("Redis unavailable. Waiting for database reconciliation.");
			return;
		}

		processBatch();
	}

	@Scheduled(fixedDelayString = "${app.notification.delivery.reconciliation-interval-ms:60000}")
	public void reconcilePendingDeliveries() {

		log.debug("Running notification delivery database reconciliation");

		processBatch();
	}

	private void processBatch() {

		List<String> tenantIds;
		TenantContext.setTenantId("__platform__");
		try {
			tenantIds = tenantRepository.findAll().stream()
					.filter(Tenant::isActive)
					.map(Tenant::getId)
					.toList();
		} catch (Exception exception) {
			log.error("Could not load active tenants for notification processing", exception);
			return;
		} finally {
			TenantContext.clear();
		}

		for (String tenantId : tenantIds) {
			TenantContext.setTenantId(tenantId);
			try {
				processor.recoverStaleProcessing();
				List<Long> deliveryIds = processor.claimBatch();
				for (Long deliveryId : deliveryIds) {
					processDelivery(deliveryId);
				}
			} catch (Exception exception) {
				log.error("Notification delivery batch processing failed for tenant {}", tenantId, exception);
			} finally {
				TenantContext.clear();
			}
		}
	}

	private void processDelivery(Long deliveryId) {

		try {
			NotificationDelivery delivery = processor.getDelivery(deliveryId);

			if (delivery.getChannel() == NotificationChannel.EMAIL) {

				if (delivery.getKitchenId() != null) {

					kitchenEmailSenderService.sendEmail(delivery.getKitchenId(), delivery.getDestination(),
							delivery.getSubject(), delivery.getMessage());

				} else {

					emailService.sendEmail(delivery.getDestination(), delivery.getSubject(), delivery.getMessage());
				}

			} else if (delivery.getChannel() == NotificationChannel.SMS) {

				smsService.sendSms(delivery.getDestination(), delivery.getMessage());

			} else if (delivery.getChannel() == NotificationChannel.PUSH) {

				PushNotificationService pushService = pushNotificationServiceProvider.getIfAvailable();

				if (pushService == null) {
					throw new IllegalStateException("Push notification service is not available");
				}

				pushService.sendPush(delivery.getDestination(), delivery.getSubject(), delivery.getMessage());
			} else {
				throw new IllegalStateException("Unsupported notification channel: " + delivery.getChannel());
			}

			processor.markSent(deliveryId);

			log.info("Notification delivery completed. deliveryId={}", deliveryId);

		} catch (InvalidDeviceTokenException exception) {

			log.warn("Permanent push delivery failure. deliveryId={}, error={}", deliveryId, exception.getMessage());

			try {
				processor.markPermanentlyFailed(deliveryId, exception.getMessage());
			} catch (Exception updateException) {
				log.error("Could not mark notification permanently failed. deliveryId={}", deliveryId, updateException);
			}

		} catch (Exception exception) {

			log.error("Notification delivery failed. deliveryId={}, error={}", deliveryId, exception.getMessage());

			try {
				processor.markFailed(deliveryId, exception.getMessage());
			} catch (Exception updateException) {
				log.error("Could not update notification delivery status. deliveryId={}", deliveryId, updateException);
			}
		}
	}
}