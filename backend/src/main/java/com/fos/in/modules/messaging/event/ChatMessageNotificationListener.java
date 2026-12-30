
package com.fos.in.modules.messaging.event;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.fos.in.modules.messaging.enums.NotificationType;
import com.fos.in.modules.messaging.service.NotificationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class ChatMessageNotificationListener {

	private final NotificationService notificationService;

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void handleChatMessageNotification(ChatMessageNotificationEvent event) {

		for (Long recipientId : event.recipientIds()) {
			try {
				notificationService.createNotification(recipientId, "New message from " + event.senderName(),
						event.preview(), NotificationType.NEW_CHAT_MESSAGE, "CONVERSATION", event.conversationId());

			} catch (Exception exception) {
				log.error("Failed to create chat notification. conversationId={}, recipientId={}",
						event.conversationId(), recipientId, exception);
			}
		}
	}
}
