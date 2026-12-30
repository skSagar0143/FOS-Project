package com.fos.in.modules.messaging.service;

import org.springframework.data.domain.Page;

import com.fos.in.modules.messaging.dto.ChatMessageResponse;
import com.fos.in.modules.messaging.dto.SendMessageRequest;

public interface ChatMessageService {

	ChatMessageResponse sendMessage(Long orderId, Long senderId, SendMessageRequest request);

	Page<ChatMessageResponse> getMessages(Long orderId, Long userId, int page, int size);

	void markAsRead(Long orderId, Long userId);
}
