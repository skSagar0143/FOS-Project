package com.fos.in.modules.messaging.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.messaging.dto.ChatMessageResponse;
import com.fos.in.modules.messaging.dto.SendMessageRequest;
import com.fos.in.modules.messaging.entity.ChatMessage;
import com.fos.in.modules.messaging.entity.Conversation;
import com.fos.in.modules.messaging.entity.ConversationParticipant;
import com.fos.in.modules.messaging.enums.ConversationStatus;
import com.fos.in.modules.messaging.enums.MessageType;
import com.fos.in.modules.messaging.event.ChatMessageNotificationEvent;
import com.fos.in.modules.messaging.repository.ChatMessageRepository;
import com.fos.in.modules.messaging.repository.ConversationParticipantRepository;
import com.fos.in.modules.messaging.repository.ConversationRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class ChatMessageServiceImpl implements ChatMessageService {

	private final ChatMessageRepository chatMessageRepository;
	private final ConversationRepository conversationRepository;
	private final ConversationParticipantRepository participantRepository;
	private final ConversationService conversationService;
	private final UserRepository userRepository;
	private final ApplicationEventPublisher eventPublisher;

	@Override
	public ChatMessageResponse sendMessage(Long orderId, Long senderId, SendMessageRequest request) {

		if (request == null) {
			throw new IllegalArgumentException("Message request is required");
		}

		Conversation conversation = conversationService.getConversationForUser(orderId, senderId);

		if (conversation.getStatus() != ConversationStatus.OPEN) {
			throw new IllegalStateException("Conversation is closed");
		}

		validateMessage(request);

		User sender = userRepository.findById(senderId)
				.orElseThrow(() -> new IllegalArgumentException("Sender not found"));

		ChatMessage message = new ChatMessage();
		message.setConversation(conversation);
		message.setSender(sender);
		message.setMessageType(request.getMessageType());
		message.setContent(request.getContent());
		message.setAttachmentUrl(request.getAttachmentUrl());

		ChatMessage savedMessage = chatMessageRepository.save(message);

		conversation.setLastMessageAt(savedMessage.getCreatedAt());
		conversationRepository.save(conversation);

		sendChatNotifications(conversation, sender, savedMessage);

		return toResponse(savedMessage);
	}

	private void sendChatNotifications(Conversation conversation, User sender, ChatMessage message) {

		String preview;

		if (message.getMessageType() == MessageType.TEXT) {

			preview = message.getContent() == null ? "New message" : message.getContent();

			if (preview.length() > 100) {
				preview = preview.substring(0, 100) + "...";
			}

		} else if (message.getMessageType() == MessageType.IMAGE) {

			preview = "Sent an image";

		} else {

			preview = "Sent a file";
		}

		List<Long> recipientIds = participantRepository.findAllByConversationId(conversation.getId()).stream()
				.map(ConversationParticipant::getUser).filter(user -> !user.getId().equals(sender.getId()))
				.map(User::getId).distinct().toList();

		if (recipientIds.isEmpty()) {
			return;
		}

		eventPublisher.publishEvent(new ChatMessageNotificationEvent(conversation.getId(), sender.getId(),
				sender.getFullName(), preview, recipientIds));

		log.info("Chat notification event published. conversationId={}, recipientCount={}", conversation.getId(),
				recipientIds.size());
	}

	@Override
	@Transactional(readOnly = true)
	public Page<ChatMessageResponse> getMessages(Long orderId, Long userId, int page, int size) {

		if (page < 0) {
			throw new IllegalArgumentException("Page must be zero or greater");
		}

		if (size < 1 || size > 100) {
			throw new IllegalArgumentException("Page size must be between 1 and 100");
		}

		Conversation conversation = conversationService.getConversationForUser(orderId, userId);

		return chatMessageRepository
				.findAllByConversationIdOrderByCreatedAtDescIdDesc(conversation.getId(), PageRequest.of(page, size))
				.map(this::toResponse);
	}

	@Override
	public void markAsRead(Long orderId, Long userId) {

		Conversation conversation = conversationService.getConversationForUser(orderId, userId);

		ConversationParticipant participant = participantRepository
				.findByConversationIdAndUserId(conversation.getId(), userId)
				.orElseThrow(() -> new IllegalArgumentException("Conversation participant not found"));

		participant.setLastReadAt(LocalDateTime.now());

		participantRepository.save(participant);
	}

	private void validateMessage(SendMessageRequest request) {

		MessageType messageType = request.getMessageType();

		if (messageType == null) {
			throw new IllegalArgumentException("Message type is required");
		}

		String content = request.getContent();
		String attachmentUrl = request.getAttachmentUrl();

		if (content != null && content.length() > 5000) {
			throw new IllegalArgumentException("Message cannot exceed 5000 characters");
		}

		if (messageType == MessageType.TEXT) {

			if (content == null || content.isBlank()) {
				throw new IllegalArgumentException("Text message cannot be empty");
			}

			if (attachmentUrl != null && !attachmentUrl.isBlank()) {
				throw new IllegalArgumentException("Text messages cannot contain attachments");
			}
			if (attachmentUrl != null && attachmentUrl.length() > 2000) {
				throw new IllegalArgumentException("Attachment URL cannot exceed 2000 characters");
			}

		} else if (messageType == MessageType.IMAGE || messageType == MessageType.FILE) {

			if (attachmentUrl == null || attachmentUrl.isBlank()) {
				throw new IllegalArgumentException("Attachment URL is required");
			}

			if (content != null && content.length() > 5000) {
				throw new IllegalArgumentException("Message cannot exceed 5000 characters");
			}

		} else {
			throw new IllegalArgumentException("Unsupported message type");
		}
	}

	private ChatMessageResponse toResponse(ChatMessage message) {

		return ChatMessageResponse.builder().id(message.getId()).conversationId(message.getConversation().getId())
				.senderId(message.getSender().getId()).senderName(message.getSender().getFullName())
				.messageType(message.getMessageType()).content(message.getContent())
				.attachmentUrl(message.getAttachmentUrl()).createdAt(message.getCreatedAt()).build();
	}
}
