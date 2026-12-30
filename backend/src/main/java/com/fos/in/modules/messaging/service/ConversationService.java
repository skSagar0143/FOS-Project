package com.fos.in.modules.messaging.service;

import java.util.List;

import com.fos.in.modules.messaging.dto.ConversationResponse;
import com.fos.in.modules.messaging.entity.Conversation;

public interface ConversationService {

	Conversation createConversation(Long orderId);

	Conversation addDeliveryPerson(Long orderId);

	void removeDeliveryPerson(Long orderId, Long deliveryPersonId);

	Conversation getConversationForUser(Long orderId, Long userId);

	void closeConversation(Long orderId, Long userId);

	List<ConversationResponse> getMyConversations(Long userId);

	ConversationResponse getConversationDetails(Long orderId, Long userId);
}