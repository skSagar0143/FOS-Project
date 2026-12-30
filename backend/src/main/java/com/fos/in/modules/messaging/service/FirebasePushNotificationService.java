
package com.fos.in.modules.messaging.service;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import com.fos.in.modules.messaging.exception.InvalidDeviceTokenException;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.Notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@ConditionalOnProperty(name = "app.firebase.enabled", havingValue = "true")
public class FirebasePushNotificationService implements PushNotificationService {

	private final FirebaseApp firebaseApp;
	private final DeviceTokenService deviceTokenService;

	@Override
	public void sendPush(String deviceToken, String title, String message) {

		Message firebaseMessage = Message.builder().setToken(deviceToken)
				.setNotification(Notification.builder().setTitle(title).setBody(message).build()).build();

		try {

			String messageId = FirebaseMessaging.getInstance(firebaseApp).send(firebaseMessage);

			log.debug("FCM push sent. messageId={}", messageId);

		} catch (FirebaseMessagingException exception) {

			if (exception.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED) {

				deviceTokenService.deactivateByToken(deviceToken);

				log.info("Deactivated an unregistered device token.");

				throw new InvalidDeviceTokenException("Device token is no longer registered with Firebase", exception);
			}

			throw new IllegalStateException("Firebase push delivery failed", exception);
		}
	}
}
