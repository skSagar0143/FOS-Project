package com.fos.in.modules.messaging.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.fos.in.modules.messaging.enums.ConversationStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ConversationResponse {

	private Long id;

	private Long orderId;

	private String orderNumber;

	private ConversationStatus status;

	private List<ConversationParticipantResponse> participants;

	private LocalDateTime lastMessageAt;

	private long unreadCount;

	private LocalDateTime createdAt;
}
