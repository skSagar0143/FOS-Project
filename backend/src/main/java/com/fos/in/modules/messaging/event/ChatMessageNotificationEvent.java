
package com.fos.in.modules.messaging.event;

import java.util.List;

public record ChatMessageNotificationEvent(Long conversationId, Long senderId, String senderName, String preview,
		List<Long> recipientIds) {

	public ChatMessageNotificationEvent {
		recipientIds = recipientIds == null ? List.of() : List.copyOf(recipientIds);
	}
}
