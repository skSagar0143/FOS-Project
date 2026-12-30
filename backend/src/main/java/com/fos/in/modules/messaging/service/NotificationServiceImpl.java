
package com.fos.in.modules.messaging.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.dto.NotificationResponse;
import com.fos.in.modules.messaging.entity.Notification;
import com.fos.in.modules.messaging.entity.NotificationPreference;
import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.repository.DeviceTokenRepository;
import com.fos.in.modules.messaging.repository.NotificationPreferenceRepository;
import com.fos.in.modules.messaging.repository.NotificationRepository;
import com.fos.in.modules.order.entity.CustomerOrder;
import com.fos.in.modules.order.repository.CustomerOrderRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class NotificationServiceImpl implements NotificationService {

	private final NotificationRepository notificationRepository;
	private final UserRepository userRepository;
	private final NotificationPreferenceRepository preferenceRepository;
	private final NotificationDeliveryService deliveryService;
	private final CustomerOrderRepository orderRepository;
	private final DeviceTokenRepository deviceTokenRepository;

	@Value("${app.notification.delivery.push-enabled:false}")
	private boolean pushDeliveryEnabled;

	@Value("${app.notification.delivery.email-enabled:false}")
	private boolean emailDeliveryEnabled;

	@Value("${app.notification.delivery.sms-enabled:false}")
	private boolean smsDeliveryEnabled;

	@Override
	public NotificationResponse createNotification(Long recipientId, String title, String message,
			NotificationType type, String referenceType, Long referenceId) {

		User recipient = userRepository.findById(recipientId)
				.orElseThrow(() -> new IllegalArgumentException("Notification recipient not found"));

		NotificationPreference preference = preferenceRepository.findByUserId(recipientId).orElse(null);

		boolean inAppEnabled = preference == null || preference.isInAppEnabled();
		boolean emailEnabled = preference == null || preference.isEmailEnabled();
		boolean smsEnabled = preference != null && preference.isSmsEnabled();
		boolean pushEnabled = preference == null || preference.isPushEnabled();

		Notification savedNotification = null;

		if (inAppEnabled) {

			Notification notification = new Notification();
			notification.setRecipient(recipient);
			notification.setTitle(title);
			notification.setMessage(message);
			notification.setType(type);
			notification.setReferenceType(referenceType);
			notification.setReferenceId(referenceId);

			savedNotification = notificationRepository.save(notification);
		}

		Long notificationId = savedNotification != null ? savedNotification.getId() : null;

		if (emailDeliveryEnabled && emailEnabled && recipient.getEmail() != null && !recipient.getEmail().isBlank()) {

			String emailBody = title + "\n\n" + message;

			Optional<Long> kitchenId = resolveCustomerOrderKitchenId(recipient, referenceType, referenceId);

			if (kitchenId.isPresent()) {

				deliveryService.queueKitchenEmail(notificationId, kitchenId.get(), recipient.getEmail(), title,
						emailBody);

			} else {

				deliveryService.queueEmail(notificationId, recipient.getEmail(), title, emailBody);
			}
		}

		if (smsDeliveryEnabled && smsEnabled && recipient.getPhone() != null && !recipient.getPhone().isBlank()) {

			deliveryService.queueSms(notificationId, recipient.getPhone(), title + ": " + message);
		}

		if (pushDeliveryEnabled && pushEnabled) {

			List<com.fos.in.modules.messaging.entity.DeviceToken> deviceTokens = deviceTokenRepository
					.findAllByUserIdAndActiveTrue(recipientId);

			for (com.fos.in.modules.messaging.entity.DeviceToken deviceToken : deviceTokens) {

				deliveryService.queuePush(notificationId, deviceToken.getToken(), title, message);
			}
		}

		log.info("Notification processed for userId={}, type={}, inAppEnabled={}", recipientId, type, inAppEnabled);

		return savedNotification != null ? toResponse(savedNotification) : null;
	}

	private Optional<Long> resolveCustomerOrderKitchenId(User recipient, String referenceType, Long referenceId) {

		if (recipient.getRole() != UserRole.CUSTOMER || !"ORDER".equalsIgnoreCase(referenceType)
				|| referenceId == null) {

			return Optional.empty();
		}

		CustomerOrder order = orderRepository.findById(referenceId).orElse(null);

		if (order == null || order.getKitchen() == null) {

			log.warn("Kitchen not found for customer order notification. orderId={}", referenceId);

			return Optional.empty();
		}

		return Optional.of(order.getKitchen().getId());
	}

	@Override
	@Transactional(readOnly = true)
	public Page<NotificationResponse> getMyNotifications(Long userId, int page, int size) {

		validatePagination(page, size);

		return notificationRepository.findAllByRecipientIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size))
				.map(this::toResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public long getUnreadCount(Long userId) {
		return notificationRepository.countByRecipientIdAndReadAtIsNull(userId);
	}

	@Override
	public void markAsRead(Long notificationId, Long userId) {

		Notification notification = notificationRepository.findByIdAndRecipientId(notificationId, userId)
				.orElseThrow(() -> new IllegalArgumentException("Notification not found"));

		if (notification.getReadAt() == null) {
			notification.setReadAt(LocalDateTime.now());
			notificationRepository.save(notification);
		}
	}

	@Override
	public void markAllAsRead(Long userId) {

		List<Notification> notifications = notificationRepository
				.findAllByRecipientIdAndReadAtIsNullOrderByCreatedAtDesc(userId);

		if (notifications.isEmpty()) {
			return;
		}

		LocalDateTime now = LocalDateTime.now();

		notifications.forEach(notification -> notification.setReadAt(now));

		notificationRepository.saveAll(notifications);

		log.info("All notifications marked as read for user ID: {}", userId);
	}

	private NotificationResponse toResponse(Notification notification) {

		return NotificationResponse.builder().id(notification.getId()).title(notification.getTitle())
				.message(notification.getMessage()).type(notification.getType())
				.referenceType(notification.getReferenceType()).referenceId(notification.getReferenceId())
				.read(notification.getReadAt() != null).createdAt(notification.getCreatedAt())
				.readAt(notification.getReadAt()).build();
	}

	private void validatePagination(int page, int size) {

		if (page < 0) {
			throw new IllegalArgumentException("Page number cannot be negative");
		}

		if (size < 1 || size > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}
	}
}
