
package com.fos.in.modules.messaging.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.fos.in.modules.messaging.entity.NotificationDelivery;
import com.fos.in.modules.messaging.enums.NotificationChannel;
import com.fos.in.modules.messaging.repository.NotificationDeliveryRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationDeliveryServiceImpl implements NotificationDeliveryService {

	private final NotificationDeliveryRepository deliveryRepository;
	private final NotificationRedisSignalService redisSignalService;

	@Override
	@Transactional
	public void queueEmail(Long notificationId, String destination, String subject, String message) {

		saveDelivery(notificationId, null, NotificationChannel.EMAIL, destination, subject, message);
	}

	@Override
	@Transactional
	public void queueKitchenEmail(Long notificationId, Long kitchenId, String destination, String subject,
			String message) {

		if (kitchenId == null) {
			throw new IllegalArgumentException("Kitchen ID is required");
		}

		saveDelivery(notificationId, kitchenId, NotificationChannel.EMAIL, destination, subject, message);
	}

	@Override
	@Transactional
	public void queueSms(Long notificationId, String destination, String message) {

		saveDelivery(notificationId, null, NotificationChannel.SMS, destination, null, message);
	}

	private void saveDelivery(Long notificationId, Long kitchenId, NotificationChannel channel, String destination,
			String subject, String message) {

		NotificationDelivery delivery = new NotificationDelivery();

		delivery.setNotificationId(notificationId);
		delivery.setKitchenId(kitchenId);
		delivery.setChannel(channel);
		delivery.setDestination(destination);
		delivery.setSubject(subject);
		delivery.setMessage(message);

		deliveryRepository.save(delivery);

		signalAfterCommit();
	}

	private void signalAfterCommit() {

		if (TransactionSynchronizationManager.isSynchronizationActive()) {

			TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {

				@Override
				public void afterCommit() {
					redisSignalService.signalPendingDeliveries();
				}
			});
		}
	}

	@Override
	@Transactional
	public void queuePush(Long notificationId, String deviceToken, String title, String message) {

		if (deviceToken == null || deviceToken.isBlank()) {
			throw new IllegalArgumentException("Device token is required");
		}

		saveDelivery(notificationId, null, NotificationChannel.PUSH, deviceToken, title, message);
	}
}
