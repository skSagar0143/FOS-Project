package com.fos.in.modules.messaging.dto;

import java.time.LocalDateTime;

import com.fos.in.modules.messaging.enums.MessageType;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatMessageResponse {

	private Long id;

	private Long conversationId;

	private Long senderId;

	private String senderName;

	private MessageType messageType;

	private String content;

	private String attachmentUrl;

	private LocalDateTime createdAt;
}
