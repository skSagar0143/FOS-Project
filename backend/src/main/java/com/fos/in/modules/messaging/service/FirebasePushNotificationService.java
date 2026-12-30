package com.fos.in.modules.messaging.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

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
public class FirebasePushNotificationService implements PushNotificationService {

	private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

	private final ObjectProvider<FirebaseApp> firebaseAppProvider;
	private final DeviceTokenService deviceTokenService;
	private final RestClient restClient = RestClient.create();

	@Override
	public void sendPush(String deviceToken, String title, String message) {

		if (isExpoPushToken(deviceToken)) {
			sendExpoPush(deviceToken, title, message);
			return;
		}

		FirebaseApp firebaseApp = firebaseAppProvider.getIfAvailable();
		if (firebaseApp == null) {
			throw new IllegalStateException("Firebase is not configured for native FCM device tokens");
		}

		Message firebaseMessage = Message.builder().setToken(deviceToken)
				.setNotification(Notification.builder().setTitle(title).setBody(message).build()).build();

		try {

			String messageId = FirebaseMessaging.getInstance(firebaseApp).send(firebaseMessage);

			log.debug("FCM push sent. messageId={}", messageId);

		} catch (FirebaseMessagingException exception) {

			if (exception.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED) {

				deviceTokenService.deactivateByToken(deviceToken);

				log.info("Deactivated an unregistered FCM device token.");

				throw new InvalidDeviceTokenException("Device token is no longer registered with Firebase", exception);
			}

			throw new IllegalStateException("Firebase push delivery failed", exception);
		}
	}

	private void sendExpoPush(String deviceToken, String title, String message) {

		Map<String, Object> payload = Map.of(
				"to", deviceToken,
				"title", title,
				"body", message,
				"sound", "default",
				"priority", "high");

		Map<?, ?> response = restClient.post()
				.uri(EXPO_PUSH_URL)
				.contentType(MediaType.APPLICATION_JSON)
				.accept(MediaType.APPLICATION_JSON)
				.body(payload)
				.retrieve()
				.body(Map.class);

		if (response == null) {
			throw new IllegalStateException("Expo push service returned an empty response");
		}

		Object data = response.get("data");
		if (data instanceof Map<?, ?> ticket) {
			validateExpoTicket(ticket, deviceToken);
			return;
		}

		if (data instanceof List<?> tickets && !tickets.isEmpty() && tickets.get(0) instanceof Map<?, ?> ticket) {
			validateExpoTicket(ticket, deviceToken);
			return;
		}

		throw new IllegalStateException("Expo push service returned an unexpected ticket response");
	}

	private void validateExpoTicket(Map<?, ?> ticket, String deviceToken) {

		if (!"error".equals(ticket.get("status"))) {
			log.debug("Expo push accepted. ticketId={}", ticket.get("id"));
			return;
		}

		Object detailsObject = ticket.get("details");
		String errorCode = detailsObject instanceof Map<?, ?> details
				? String.valueOf(details.get("error"))
				: "UnknownExpoPushError";

		if ("DeviceNotRegistered".equals(errorCode)) {
			deviceTokenService.deactivateByToken(deviceToken);
			throw new InvalidDeviceTokenException("Expo push token is no longer registered", null);
		}

		throw new IllegalStateException("Expo push delivery failed: " + errorCode);
	}

	private boolean isExpoPushToken(String deviceToken) {
		return deviceToken != null
				&& (deviceToken.startsWith("ExponentPushToken[") || deviceToken.startsWith("ExpoPushToken["));
	}
}
